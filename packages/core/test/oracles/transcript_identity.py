"""Transcript identity of every file under a root: an independent test oracle.

Implements, from the RFC text alone, what RFC-0003 Design "Identity" gives
each regular file under a chosen root (REQ-ING-012, 013, 024, 031; REQ-ING-015
for sidecars), reaching the adapter through Design "Claim rules" (with the
credential list of RFC-0002, "Credential list", and REQ-SEC-101, 106) and
Design "Content signatures" (REQ-ING-004, 022, 023). Line and line-hash rules
are RFC-0002 "Hash definitions"; the parse limits are RFC-0002 REQ-SEC-055.
Format facts: the Claude Code record types of research 7141-1 (field catalog
groups, without `turn_ended`, which section 9 E6 marks as another harness);
the 13 Codex `RolloutItem` variants of research 7141-3 section 3, in their
serialized snake_case form; the agent CLI 1.x `meta` row `'0'` value as the
hex encoding of UTF-8 JSON (research 7141-2 section 3); the 2.x
`agentHost:sessionManifest` value as JSON (research 7141-20 section 6.1).

Readings where the RFC is silent, stated so a reviewer can check them:
- An empty string names no `sessionId`, `agentId` or Codex `payload.id`, as
  REQ-ING-024 treats an empty identity row.
- Codex identity comes from the first `session_meta` line whose `payload.id`
  is a non-empty string.
- The agent CLI 1.x `meta` row `'0'` value is read with surrounding
  whitespace removed before it is hex-decoded.
- A set holding both the 1.x tables (`blobs`, `meta`) and the 2.x tables
  (`ItemTable`, `cursorDiskKV`) is read as 1.x.

Standard library only (D7141-058); run with `-I` (RFC-0008 REQ-BLD-078). It
opens SQLite sets only as copies in a temporary directory, so the root is
never written. Prints one JSON object, keys sorted: each regular file's path
relative to the root (`/`-separated) mapped to its identity, `no-identity`,
`preserved` or `unclaimed`. It never prints record text.

Exit status: 0 when the root was read, 2 on a usage error or an unreadable
root.
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import os
import re
import shutil
import sqlite3
import stat
import sys
import tempfile
from typing import Any

BOM = b"\xef\xbb\xbf"
PARSE_BYTES = 4 * 1024 * 1024  # RFC-0002 REQ-SEC-055: 4 MiB
JSON_VALUES = 1_000_000
NESTING = 256
ROUTER_WINDOW = 64  # RFC-0003 REQ-ING-004

CREDENTIAL_NAMES = [
    "state.vscdb", "state.vscdb.*", "state.vscdb-*", "auth.json", "credentials.json", "secrets.json",
    ".env", ".env.*", "*.pem", "id_rsa", "id_dsa", "id_ecdsa", "id_ed25519",
    "oauth_creds.json", "mcp-oauth-tokens.json", "a2a-oauth-tokens.json", "unified-install-secret",
]
CREDENTIAL_PATHS = [[".gemini", "config", "config.json"]]

CLAUDE_CODE_TYPES = set(
    "agent-name ai-title api-request api-request-blob api-request-route api-request-shape "
    "artifact-autoreact-ledger artifact-comment-monitor assistant atis-latch attachment continued-in "
    "cost-state custom-title data-flow-incomplete data-flow-records derived-from file-history-delta "
    "file-history-snapshot frame-link last-prompt mode permission-mode pr-link progress queue-operation "
    "session-owner system tools-used user".split()
)
CODEX_TYPES = set(
    "session_meta dynamic_tools_updated response_item inter_agent_communication "
    "inter_agent_communication_metadata compacted turn_context token_usage_record world_state "
    "security_risk_score retained_context event_msg realtime_item".split()
)

SIDECAR_RULES = [
    "**/subagents/**/*.meta.json", "**/subagents/workflows/*/journal.jsonl", "**/tool-results/*.txt",
    "**/brain/*/.system_generated/messages/*.json", "**/brain/*/.system_generated/steps/*/output.txt",
    "**/brain/*/.system_generated/tasks/*.log", "**/brain/*/*.md", "**/brain/*/*.md.resolved*",
    "**/brain/*/*.md.metadata.json", "**/annotations/*.pbtxt",
]
SIDECARS_BESIDE = {"store.db": ("meta.json", "prompt_history.json"), "session.sqlite": ("meta.json", "usage.json")}
PRESERVED_RULES = ["**/conversations/*.pb", "**/implicit/*.pb", "**/rollout-*.jsonl.zst"]
TRANSCRIPT_RULES = ["**/*.jsonl", "**/brain/*/.system_generated/logs/overview.txt"]
SET_RULES = [
    ("cursor-cli", "**/store.db"), ("cursor-cli", "**/session.sqlite"),
    ("antigravity", "**/conversations/*.db"), ("antigravity", "**/conversations_precompact/*.db"),
]
MEMBER_SUFFIXES = ("-wal", "-shm", "-journal")


def glob_re(pattern: str) -> re.Pattern[str]:
    """RFC-0003 claim pattern: `**/` any number of directories, `*` any part of one name."""
    out = []
    for seg in pattern.split("/"):
        if seg == "**":
            out.append("(?:[^/]+/)*")
        else:
            out.append(re.escape(seg).replace(r"\*", "[^/]*") + "/")
    return re.compile("".join(out)[:-1] + r"\Z")


def matches(pattern: str, rel: str) -> bool:
    return glob_re(pattern).match(rel) is not None


def is_credential(rel: str, abs_path: str) -> bool:
    name = rel.rsplit("/", 1)[-1].lower()
    for pat in CREDENTIAL_NAMES:
        p = pat.lower()
        if fnmatch.fnmatchcase(name, p) or (not p.startswith(".") and fnmatch.fnmatchcase(name, "." + p)):
            return True
    segs = [s.lower() for s in re.split(r"[\\/]", abs_path) if s]
    return any(segs[-len(p):] == p for p in CREDENTIAL_PATHS)


def claim(rel: str, abs_path: str, siblings: set[str]) -> tuple[str, str | None, str]:
    """(kind, adapter, set key) by RFC-0003 claim order: credential list, sidecars, preserved files, other rows."""
    if is_credential(rel, abs_path):
        return ("unclaimed", None, "")
    name = rel.rsplit("/", 1)[-1]
    if any(matches(p, rel) for p in SIDECAR_RULES):
        return ("sidecar", None, "")
    for store, names in SIDECARS_BESIDE.items():
        if name in names and store in siblings:
            return ("sidecar", None, "")
    if any(matches(p, rel) for p in PRESERVED_RULES):
        return ("preserved", None, "")
    if matches(TRANSCRIPT_RULES[0], rel) or matches(TRANSCRIPT_RULES[1], rel):
        return ("transcript", None, "")
    for adapter, pat in SET_RULES:
        for sfx in ("",) + MEMBER_SUFFIXES:
            if rel.endswith(sfx) and matches(pat, rel[: len(rel) - len(sfx)] if sfx else rel):
                return ("set", adapter, rel[: len(rel) - len(sfx)] if sfx else rel)
    return ("unclaimed", None, "")


def split_lines(data: bytes) -> list[bytes]:
    """RFC-0002 "Hash definitions": lines end at LF, a CR before LF is part of the ending, BOM not in line 1."""
    if data.startswith(BOM):
        data = data[3:]
    parts = data.split(b"\n")
    tail = parts.pop()  # bytes after the last LF: a final line with no ending (any CR in it is content), or b""
    lines = [p[:-1] if p.endswith(b"\r") else p for p in parts]
    if tail:
        lines.append(tail)
    return lines


def _reject_constant(name: str) -> Any:
    raise ValueError(f"not JSON: {name}")


def _within_limits(value: Any) -> bool:
    count, stack = 0, [(value, 1)]
    while stack:
        v, depth = stack.pop()
        count += 1
        if count > JSON_VALUES:
            return False
        if isinstance(v, (dict, list)):
            if depth > NESTING:
                return False
            children = v.values() if isinstance(v, dict) else v
            stack.extend((c, depth + 1) for c in children)
    return True


def parse_object(line: bytes) -> dict[str, Any] | None:
    """A line parsed as a JSON object within the RFC-0002 REQ-SEC-055 limits, else None."""
    if len(line) > PARSE_BYTES:
        return None
    try:
        value = json.loads(line.decode("utf-8"), parse_constant=_reject_constant)
    except (UnicodeDecodeError, ValueError, RecursionError):
        return None
    if not isinstance(value, dict) or not _within_limits(value):
        return None
    return value


def route(lines: list[bytes]) -> str | None:
    """RFC-0003 "Content signatures": the first of the first 64 lines that satisfies a row, rows in table order."""
    for line in lines[:ROUTER_WINDOW]:
        o = parse_object(line)
        if o is None:
            continue
        t = o.get("type")
        if all(k in o for k in ("timestamp", "payload")) and isinstance(t, str) and t in CODEX_TYPES:
            return "codex"
        if all(k in o for k in ("step_index", "source", "type", "status", "created_at")):
            return "antigravity"
        if set(o) == {"role", "message"}:
            return "cursor-cli"
        if isinstance(t, str) and t in CLAUDE_CODE_TYPES:
            return "claude-code"
    return None


def utf8_key(s: str) -> bytes:
    return s.encode("utf-8", "surrogatepass")


def dominant(counts: dict[str, int]) -> str | None:
    """REQ-ING-013: the value the most records name, the smallest in byte order on a tie."""
    if not counts:
        return None
    top = max(counts.values())
    return min((v for v, n in counts.items() if n == top), key=utf8_key)


def non_empty(v: Any) -> str | None:
    return v if isinstance(v, str) and v != "" else None


def claude_code_identity(lines: list[bytes]) -> str | None:
    sessions: dict[str, int] = {}
    agents: dict[str, int] = {}
    sidechain = False
    for line in lines:
        o = parse_object(line)
        if o is None:
            continue
        sid, aid = non_empty(o.get("sessionId")), non_empty(o.get("agentId"))
        if sid is not None:
            sessions[sid] = sessions.get(sid, 0) + 1
        if aid is not None:
            agents[aid] = agents.get(aid, 0) + 1
        if o.get("isSidechain") is True:
            sidechain = True
    sid = dominant(sessions)
    if sid is None:
        return None
    return f"claude-code:{sid}:{(dominant(agents) or 'sidechain') if sidechain else 'main'}"


def codex_identity(lines: list[bytes]) -> str | None:
    for line in lines:
        o = parse_object(line)
        if o is None or o.get("type") != "session_meta" or not isinstance(o.get("payload"), dict):
            continue
        tid = non_empty(o["payload"].get("id"))
        if tid is not None:
            return f"codex:{tid}"
    return None


def jsonl_identity(data: bytes) -> str | None:
    lines = split_lines(data)
    adapter = route(lines)
    if adapter == "claude-code":
        return claude_code_identity(lines)
    if adapter == "codex":
        return codex_identity(lines)
    if adapter in ("cursor-cli", "antigravity"):
        return f"{adapter}:anon:{hashlib.sha256(lines[0]).hexdigest()}"
    return None


def text_of(v: Any) -> str | None:
    if isinstance(v, bytes):
        try:
            return v.decode("utf-8")
        except UnicodeDecodeError:
            return None
    return v if isinstance(v, str) else None


def json_object(text: str | None) -> dict[str, Any] | None:
    if text is None:
        return None
    try:
        v = json.loads(text, parse_constant=_reject_constant)
    except (ValueError, RecursionError):
        return None
    return v if isinstance(v, dict) else None


def set_identity(adapter: str, members: dict[str, str]) -> str | None:
    """RFC-0003 "Identity" for a source set, read from a copy of its members (REQ-ING-024 for the failures)."""
    db = members.get("")
    if db is None:
        return None
    with tempfile.TemporaryDirectory(prefix="viewsesh-oracle-") as tmp:
        for sfx, src in members.items():
            shutil.copyfile(src, os.path.join(tmp, "set.db" + sfx))
        try:
            con = sqlite3.connect(os.path.join(tmp, "set.db"))
            try:
                return read_set_identity(adapter, con)
            finally:
                con.close()
        except sqlite3.Error:
            return None


def read_set_identity(adapter: str, con: sqlite3.Connection) -> str | None:
    tables = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
    if adapter == "antigravity":
        if not {"trajectory_meta", "steps"} <= tables:
            return None
        cols = [d[1] for d in con.execute('PRAGMA table_info("trajectory_meta")')]
        if "cascade_id" not in cols:
            return None
        rows = con.execute('SELECT cascade_id FROM "trajectory_meta"').fetchall()
        cid = non_empty(text_of(rows[0][0])) if len(rows) == 1 else None
        return f"antigravity:{cid}" if cid else None
    if {"blobs", "meta"} <= tables:
        rows = [r for r in con.execute('SELECT key, value FROM "meta"') if text_of(r[0]) == "0"]
        if len(rows) != 1:
            return None
        hex_text = (text_of(rows[0][1]) or "").strip()
        try:
            obj = json_object(bytes.fromhex(hex_text).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None
        aid = non_empty(obj.get("agentId")) if obj else None
        return f"cursor-cli:{aid}" if aid else None
    if {"ItemTable", "cursorDiskKV"} <= tables:
        rows = [r for r in con.execute('SELECT key, value FROM "ItemTable"') if text_of(r[0]) == "agentHost:sessionManifest"]
        if len(rows) != 1:
            return None
        obj = json_object(text_of(rows[0][1]))
        sid = non_empty(obj.get("sessionId")) if obj else None
        return f"cursor-cli:{sid}" if sid else None
    return None


def regular_files(root: str) -> list[str]:
    out: list[str] = []
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        dirnames.sort()
        for name in sorted(filenames):
            full = os.path.join(dirpath, name)
            if stat.S_ISREG(os.lstat(full).st_mode):
                out.append(os.path.relpath(full, root).replace(os.sep, "/"))
    return sorted(out)


def identities(root: str) -> dict[str, str]:
    result: dict[str, str] = {}
    sets: dict[str, tuple[str, dict[str, str], list[str]]] = {}
    for rel in regular_files(root):
        full = os.path.join(root, *rel.split("/"))
        siblings = set(os.listdir(os.path.dirname(full)))
        kind, adapter, key = claim(rel, os.path.abspath(full), siblings)
        if kind == "transcript":
            with open(full, "rb") as f:
                result[rel] = jsonl_identity(f.read()) or "no-identity"
        elif kind == "set":
            _, members, rels = sets.setdefault(key, (adapter or "", {}, []))
            members[rel[len(key):]] = full
            rels.append(rel)
        else:
            result[rel] = {"sidecar": "no-identity", "preserved": "preserved"}.get(kind, "unclaimed")
    for adapter, members, rels in sets.values():
        ident = set_identity(adapter, members) or "no-identity"
        for rel in rels:
            result[rel] = ident
    return result


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(
        prog="transcript_identity.py",
        description=(
            "Print, as one JSON object, the transcript identity RFC-0003 Design 'Identity' gives each regular "
            "file under ROOT, or no-identity, preserved or unclaimed (REQ-ING-012, 013, 024, 031)."
        ),
        epilog="Exit: 0 root read, 2 usage error or unreadable root.",
    )
    parser.add_argument("root", help="the chosen root, as an adapter is given it")
    args = parser.parse_args(argv)
    if not os.path.isdir(args.root):
        print(f"transcript_identity.py: not a directory: {args.root}", file=sys.stderr)
        return 2
    try:
        print(json.dumps(identities(args.root), sort_keys=True, ensure_ascii=True))
    except OSError as e:
        print(f"transcript_identity.py: cannot read {args.root}: {e.strerror}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
