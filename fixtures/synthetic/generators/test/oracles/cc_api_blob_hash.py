"""Recompute Claude Code api-request-blob hashes: an independent test oracle.

RFC-0003 REQ-ING-016 (research 7141-1 section 5.7 and Verification V4): a
blob's `hash` is the SHA-256 hex of
json.dumps(message, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
encoded as UTF-8, after a string `message.content` is wrapped as
[{"type": "text", "text": <content>}].

Standard library only (D7141-058). Reads the file as bytes and prints one line
per api-request-blob line, in file order: "<1-based line number> ok" or
"<1-based line number> mismatch". A leading UTF-8 BOM and a trailing CR are
removed before a line is parsed. It never prints record text.

Exit status: 0 when the file was read (mismatches included), 2 on a usage
error or an unreadable file.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from typing import Any

BOM = b"\xef\xbb\xbf"


def blob_hash(message: dict[str, Any]) -> str:
    """The REQ-ING-016 hash of one blob message."""
    content = message.get("content")
    if isinstance(content, str):
        message = {**message, "content": [{"type": "text", "text": content}]}
    text = json.dumps(message, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def parse_line(raw: bytes) -> Any:
    """A line parsed as JSON (BOM and CR removed), or None when it does not parse."""
    line = raw[len(BOM):] if raw.startswith(BOM) else raw
    if line.endswith(b"\r"):
        line = line[:-1]
    try:
        return json.loads(line.decode("utf-8"))
    except (UnicodeDecodeError, ValueError, RecursionError):
        return None


def check(data: bytes) -> list[str]:
    """One "<line> ok" or "<line> mismatch" per api-request-blob line."""
    out: list[str] = []
    for number, raw in enumerate(data.split(b"\n"), start=1):
        record = parse_line(raw)
        if not isinstance(record, dict) or record.get("type") != "api-request-blob":
            continue
        message = record.get("message")
        stored = record.get("hash")
        try:
            ok = isinstance(message, dict) and isinstance(stored, str) and blob_hash(message) == stored
        except (TypeError, ValueError, RecursionError):
            ok = False
        out.append(f"{number} {'ok' if ok else 'mismatch'}")
    return out


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(
        prog="cc_api_blob_hash.py",
        description=(
            "Recompute the hash of every Claude Code api-request-blob line of a JSON Lines file "
            "(RFC-0003 REQ-ING-016) and print '<line> ok' or '<line> mismatch' per blob."
        ),
        epilog="Exit: 0 file read (mismatches included), 2 usage error or unreadable file.",
    )
    parser.add_argument("file", help="a Claude Code JSON Lines transcript")
    args = parser.parse_args(argv)
    try:
        with open(args.file, "rb") as f:
            data = f.read()
    except OSError as e:
        print(f"cc_api_blob_hash.py: cannot read {args.file}: {e.strerror}", file=sys.stderr)
        return 2
    for line in check(data):
        print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
