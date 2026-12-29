// RFC-0023 REQ-HCD-012 to 016. Codex reports apply_patch even when its
// matcher used Edit or Write. Successful checks leave permission undecided.
import fs from 'node:fs';
import path from 'node:path';
import { findRepoRoot, parseJsonObject } from './agy-hook.ts';
import { areaContext, localFile, startContext } from './codex-context.ts';
import { read, readingDenial, startReading } from './codex-reading.ts';
import { runHook as runCorpusGuard } from './corpus-guard.ts';
import { matchCredentialPath, runCredentialGuard } from './credential-guard.ts';
import { runFormatOnEdit } from './format-on-edit.ts';
import { parseShellSegments, runTestFirst } from './test-first.ts';

type Event = Record<string, unknown>;
type Change = { file: string; operation: 'Add' | 'Update' | 'Delete'; lines: string[] };

function deny(permissionDecisionReason: string) {
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason } };
}

function context(hookEventName: string, additionalContext: string) {
  return additionalContext ? { hookSpecificOutput: { hookEventName, additionalContext } } : {};
}

function commandOf(event: Event): string {
  const command = (event.tool_input as { command?: unknown } | null)?.command;
  if (typeof command !== 'string' || !command.trim()) throw new Error('missing tool command');
  return command;
}

// Inspect added lines only. A move has two targets for credential and
// test-first checks, but only the destination receives the new content.
function changes(command: string): Change[] {
  const lines = command.trim().split(/\r?\n/);
  if (lines.shift() !== '*** Begin Patch' || lines.pop() !== '*** End Patch') throw new Error('invalid patch delimiters');
  const files: Change[] = [];
  for (const line of lines) {
    const header = /^\*\*\* (Add|Update|Delete) File: (.+)$/.exec(line);
    const move = /^\*\*\* Move to: (.+)$/.exec(line);
    const current = files.at(-1);
    if (header) {
      files.push({ file: header[2].trim(), operation: header[1] as Change['operation'], lines: [] });
    } else if (move && current?.operation === 'Update') {
      current.operation = 'Delete';
      files.push({ file: move[1].trim(), operation: 'Update', lines: [] });
    } else if (!current || (line.startsWith('***') && line !== '*** End of File')) {
      throw new Error('invalid patch header');
    } else if (line.startsWith('+')) {
      current.lines.push(line.slice(1));
    }
  }
  if (!files.length || files.some(({ file }) => !file)) throw new Error('missing patch target');
  return files;
}

function shellPaths(command: string) {
  const reads = new Set<string>();
  const writes = new Set<string>();
  for (const [[program, ...args], output, input] of parseShellSegments(command)) {
    for (const file of input) reads.add(file);
    for (const file of output) writes.add(file);
    const name = path.basename(program ?? '').replace(/\.exe$/i, '');
    const operands = args.filter((arg) => arg && !arg.startsWith('-'));
    if (name === 'tee') {
      for (const file of operands) writes.add(file);
    } else if (['cp', 'mv', 'install'].includes(name) && operands.length > 1) {
      writes.add(operands[operands.length - 1]);
    } else if (['cat', 'head', 'tail', 'less', 'more', 'wc', 'type', 'Get-Content', 'bat'].includes(name)) {
      for (const file of operands) reads.add(file);
    } else if (['sed', 'rg', 'grep', 'awk', 'perl'].includes(name)) {
      for (const file of operands.slice(1)) reads.add(file);
    }
  }
  return { reads, writes };
}

const protectedTarget = 'Credential guard (REQ-SEC-164) blocked this request. Keep credentials outside agent tool calls.';
const guideWarning =
  'Path guidance unavailable for an external or unsafe target. Check the checkout and read applicable agents/rules/ and directory AGENTS.md files.';
const testWarning = 'Test-first check failed. Run npm run check and verify the workspace test before continuing.';
const testDenial =
  'Test-first blocked the source write (REQ-HRN-061). Add a requirement-named test in the workspace or document a reason in .test-first-bypass.';
const issuePreflightWarning =
  'issue-preflight warning: local hook failed open; .github/workflows/issues.yml remains active. Owner: hook maintainer. Fix: inspect issue-preflight logs and wire output. Retest: npm run check.';

async function pre(event: Event, root: string) {
  const tool = event.tool_name;
  const cwd = process.cwd();
  const issueCwd = typeof event.cwd === 'string' && event.cwd.trim() !== '' ? event.cwd : cwd;
  const files = new Set<string>();
  const warnings = new Set<string>();
  const credentialDeny = (name: string, args: unknown) => {
    const result = runCredentialGuard(JSON.stringify({ cwd, toolCall: { name, args } }), process.env);
    return result.stdout !== '';
  };
  const safe = (file: string, existing = false) => {
    if (localFile(root, file, existing)) return true;
    warnings.add(guideWarning);
    return false;
  };
  const checkTest = (request: string) => {
    const result = runTestFirst(request, process.env, [], (file) => safe(file, true));
    if (result.stderr && result.exitCode === 0) warnings.add(testWarning);
    return result.exitCode !== 0;
  };
  let issuePreflightMod: typeof import('./issue-preflight/index.ts') | null = null;
  const fitCodexSystemMessage = (mod: typeof import('./issue-preflight/index.ts'), base: Event, rawLines: readonly string[]): string | undefined => {
    const cleanLines: string[] = [];
    for (const raw of rawLines) {
      const clean = mod.stripDisallowedStep1Chars(raw).replace(/\n+/g, ' ').trim();
      if (clean !== '' && !cleanLines.includes(clean)) cleanLines.push(clean);
    }
    if (cleanLines.length === 0) return undefined;
    let msg = cleanLines.join('\n');
    const fits = (candidate: string): boolean =>
      Buffer.byteLength(`${JSON.stringify({ ...base, systemMessage: candidate })}\n`, 'utf8') <= mod.MAX_COMBINED_OUTPUT_BYTES;
    if (!fits(msg)) {
      let lo = 0;
      let hi = msg.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        let cut = mid;
        if (cut > 0 && msg.charCodeAt(cut - 1) >= 0xd800 && msg.charCodeAt(cut - 1) <= 0xdbff) cut -= 1;
        if (fits(msg.slice(0, cut))) lo = mid;
        else hi = mid - 1;
      }
      let finalCut = lo;
      if (finalCut > 0 && msg.charCodeAt(finalCut - 1) >= 0xd800 && msg.charCodeAt(finalCut - 1) <= 0xdbff) finalCut -= 1;
      msg = msg.slice(0, finalCut);
    }
    if (msg === '') return undefined;
    const serialized = `${JSON.stringify({ ...base, systemMessage: msg })}\n`;
    return mod.validatePreEmission({ harness: 'codex', stdout: serialized, stderr: '' }).ok ? msg : undefined;
  };
  const formatSystemMessage = (base: Event): string | undefined => {
    if (warnings.size === 0) return undefined;
    if (issuePreflightMod !== null) {
      return fitCodexSystemMessage(issuePreflightMod, base, [...warnings]);
    }
    return [...warnings].join('\n');
  };
  const checkIssuePreflight = async (input: { toolKind: 'shell' | 'mcp'; command?: string; mcpServer?: string; mcpTool?: string }) => {
    const startMs = Date.now();
    try {
      const mod = await import('./issue-preflight/index.ts');
      issuePreflightMod = mod;
      const decision = mod.evaluateIssuePreflight({ harness: 'codex', surface: 'cli', ...input, cwd: issueCwd, env: process.env }, { skipLog: true });
      let validationOutcome: 'pass' | 'withheld' = 'pass';
      let denyReason: string | null = null;
      if (decision.decision !== 'allow') {
        const wire = mod.formatWireResponse('codex', decision);
        const check = mod.validatePreEmission({ harness: 'codex', stdout: wire.stdout, stderr: wire.stderr });
        if (!check.ok) {
          validationOutcome = 'withheld';
          const failOpen = mod.staticFailOpenWire('codex');
          const parsed = JSON.parse(failOpen.stdout) as { systemMessage?: string };
          warnings.add(parsed.systemMessage ?? issuePreflightWarning);
        } else {
          const parsed = JSON.parse(wire.stdout) as {
            hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string };
            systemMessage?: string;
          };
          if (decision.decision === 'deny' && parsed.hookSpecificOutput?.permissionDecision === 'deny' && parsed.hookSpecificOutput.permissionDecisionReason) {
            denyReason = parsed.hookSpecificOutput.permissionDecisionReason;
          } else {
            warnings.add(parsed.systemMessage ?? issuePreflightWarning);
          }
        }
      }
      const extraWarnings: string[] = [];
      const pushExtra = (list: readonly string[] | undefined): void => {
        if (list === undefined) return;
        for (const w of list) {
          if (typeof w === 'string' && w.trim() !== '' && !extraWarnings.includes(w)) {
            extraWarnings.push(w);
          }
        }
      };
      pushExtra(decision.warnings);
      if (decision.operation !== undefined && decision.repoScope !== undefined) {
        const logRes = mod.appendComplianceLog(
          {
            schemaVersion: 1,
            timestamp: new Date().toISOString(),
            harness: 'codex',
            surface: 'cli',
            operation: decision.operation,
            decision: validationOutcome === 'withheld' ? 'warn-allow' : decision.decision,
            exitCode: decision.exitCode,
            ruleIds: [...decision.ruleIds],
            validationOutcome,
            durationMs: Math.max(0, Date.now() - startMs),
            repoScope: decision.repoScope,
          },
          process.env,
        );
        if (!logRes.ok) {
          pushExtra([logRes.warning]);
        } else {
          pushExtra(logRes.warnings);
        }
      }
      if (denyReason !== null) {
        const denyPayload = deny(denyReason);
        const denySystemMessage = fitCodexSystemMessage(mod, denyPayload, extraWarnings);
        return denySystemMessage !== undefined ? { ...denyPayload, systemMessage: denySystemMessage } : denyPayload;
      }
      for (const w of extraWarnings) warnings.add(w);
      return null;
    } catch {
      warnings.add(issuePreflightWarning);
      return null;
    }
  };
  let writes: Change[];
  if (tool === 'Bash') {
    const command = commandOf(event);
    if (credentialDeny('run_command', { CommandLine: command })) return deny(protectedTarget);
    const issueDeny = await checkIssuePreflight({ toolKind: 'shell', command });
    if (issueDeny) return issueDeny;
    const paths = shellPaths(command);
    for (const file of paths.reads) files.add(path.resolve(file));
    writes = Array.from(paths.writes, (file) => ({ file, operation: 'Update', lines: [command] }));
    if (checkTest(JSON.stringify({ cwd, tool_name: 'Bash', tool_input: { command } }))) return deny(testDenial);
  } else if (tool === 'apply_patch') {
    writes = changes(commandOf(event));
    if (writes.some(({ file }) => matchCredentialPath(file, process.env, cwd))) return deny(protectedTarget);
  } else {
    if (typeof tool === 'string' && tool.startsWith('mcp__')) {
      if (credentialDeny('call_mcp_tool', { Arguments: event.tool_input })) return deny(protectedTarget);
      if (tool === 'mcp__github__create_issue' || tool === 'mcp__github__update_issue') {
        const mcpTool = tool === 'mcp__github__create_issue' ? 'create_issue' : 'update_issue';
        const issueDeny = await checkIssuePreflight({ toolKind: 'mcp', mcpServer: 'github', mcpTool });
        if (issueDeny) return issueDeny;
        const msg = formatSystemMessage({});
        return msg !== undefined ? { systemMessage: msg } : {};
      }
    }
    return {};
  }

  for (const { file, operation, lines } of writes) {
    const target = path.resolve(file);
    files.add(target);
    const request = JSON.stringify({
      cwd,
      tool_name: operation === 'Add' ? 'Write' : 'Edit',
      tool_input: { file_path: target, [operation === 'Add' ? 'content' : 'new_string']: lines.join('\n') },
    });
    if (operation !== 'Delete') {
      const result = runCorpusGuard(request, process.env);
      if (result.exitCode !== 0) {
        const id = /: (G[134]) /.exec(result.stderr)?.[1] ?? 'REQ-HRN-012';
        return deny('Corpus guard blocked the write (' + id + '). Check the target and use marked synthetic fixtures under fixtures/synthetic/.');
      }
    }
    if (tool === 'apply_patch' && checkTest(request)) return deny(testDenial);
  }

  let guidance = '';
  try {
    guidance = areaContext(
      root,
      [...files].filter((file) => safe(file)),
    );
  } catch {
    warnings.add('Area guidance unavailable. Check agents/rules/ and directory AGENTS.md files before editing.');
  }
  const ctx = context('PreToolUse', guidance);
  const msg = formatSystemMessage(ctx);
  return { ...ctx, ...(msg !== undefined ? { systemMessage: msg } : {}) };
}

const formatWarning = 'Post-edit checks failed. Run npm ci and npm run check, then review the changed files.';

function post(event: Event, root: string) {
  if (event.tool_name !== 'apply_patch') return {};
  const result = typeof event.tool_response === 'string' ? parseJsonObject(event.tool_response) : event.tool_response;
  const metadata = (result as { metadata?: { exit_code?: number } })?.metadata;
  if (metadata?.exit_code !== 0) return { systemMessage: 'Patch success unconfirmed. Check the edit and retry before formatting.' };
  const warnings = new Set<string>();
  for (const { file, operation } of changes(commandOf(event))) {
    if (operation === 'Delete') continue;
    const target = path.resolve(file);
    if (!localFile(root, target, true) || matchCredentialPath(target, process.env)) {
      warnings.add('Skipped formatting an unsafe or missing patch target. Check the file inside the checkout and run npm run check.');
      continue;
    }
    const request = JSON.stringify({ cwd: root, tool_input: { file_path: target } });
    const response = runFormatOnEdit(request, process.env, {
      onFailure(tool, reason) {
        warnings.add(reason === 'missing' ? tool + ' unavailable. Run npm ci and retry.' : tool + ' failed. Run npm run check and fix the reported errors.');
      },
    });
    // Shared diagnostics can quote source. Relay only the action and fixed reminders.
    if (response.stderr) warnings.add(formatWarning);
  }
  return warnings.size ? { systemMessage: [...warnings].join('\n') } : {};
}

async function run() {
  let name: unknown;
  try {
    const event = parseJsonObject(fs.readFileSync(0, 'utf8'));
    name = event.hook_event_name;
    const root = findRepoRoot(process.cwd());
    if (name === 'SessionStart' || name === 'SubagentStart') {
      const recovery = startReading(root, event);
      try {
        const existing = startContext(root, name === 'SubagentStart' ? event.agent_type : undefined);
        return context(name, [recovery, existing].filter(Boolean).join('\n\n'));
      } catch {
        return { ...context(name, recovery), systemMessage: 'Start context unavailable. Read AGENTS.md and docs/design-principles.md in full.' };
      }
    }
    if (name === 'PreCompact' || name === 'PostCompact') {
      const systemMessage = startReading(root, event);
      return systemMessage ? { systemMessage } : {};
    }
    if (name === 'PreToolUse') {
      const checked = await pre(event, root);
      if (checked.hookSpecificOutput && 'permissionDecision' in checked.hookSpecificOutput) return checked;
      const reason = readingDenial(root, event);
      return reason ? deny(reason) : checked;
    }
    if (name === 'PostToolUse') return post(event, root);
    return {};
  } catch {
    if (name === 'PostToolUse') return { systemMessage: formatWarning };
    return deny('Pre-tool guard could not check the command or patch (REQ-HRN-012). Check the event format and run npm run check before retrying.');
  }
}

if (import.meta.main) {
  if (process.argv[2] === 'read') read(process.argv.slice(3));
  else process.stdout.write(JSON.stringify(await run()) + '\n');
}
