// The renderer's frozen string table, first-run notices, accessibility statement and message formatters (RFC-0011 REQ-UI-209, 211, 237; RFC-0001 REQ-UI-010, 017, 039, 115 to 118, 121; RFC-0010 REQ-UPD-005).
import { COMMAND_LABELS } from '../shared/commands.ts';
import { assertClaimsDiscipline } from './render-value.ts';

export type FirstRunNotice = Readonly<{ id: string; text: string }>;

/** Language of every viewsesh string; transcript-derived text carries `lang=""` instead (REQ-UI-211). */
export const UI_LANG = 'en';
/** The project's one published contact address (D7141-055). */
export const PRODUCT_CONTACT_EMAIL = 'info@nobul.tech';
/** The source repository, shown as plain text in About. */
export const PRODUCT_REPOSITORY = 'github.com/nobul-tech/viewsesh';
/** How accessibility is designed and tested, never a conformance claim (REQ-UI-237; RFC-0011 "Testing accessibility"). */
export const ACCESSIBILITY_STATEMENT =
  'viewsesh is designed and tested against WCAG 2.2 AA: automated axe-core checks run on each view in light and dark appearance, and each release gets a manual keyboard and screen-reader pass with VoiceOver, NVDA, Narrator and Orca.';

const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
};

/** Every word the renderer shows, deep-frozen; `commands` is the command table's own label map (REQ-UI-211; ruling 65ce-3-R3). */
export const STRINGS = deepFreeze({
  regions: { toolbar: 'Toolbar', library: 'Library', band: 'Provenance band', session: 'Session', detail: 'Details', status: 'Status bar' },
  commands: COMMAND_LABELS,
  actions: {
    addFolder: 'Add Folder…',
    back: 'Back',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    continue: 'Continue',
    restoreDefaults: 'Restore Defaults',
    reparse: 'Re-parse',
    pauseIndexing: 'Pause Indexing',
    resumeIndexing: 'Resume Indexing',
    restart: 'Restart to Update',
    chooseLocation: 'Choose Another Location…',
    openPreserving: 'Preserving Agent Sessions',
    go: 'Go',
    changeLocation: 'Change Location…',
    clearConfirmations: 'Clear Confirmations',
  },
  firstRun: { heading: 'Before you start' },
  empty: { heading: 'No sessions yet', dropHint: 'Choose Add Folder… or drop a folder on this window to add its sessions.' },
  library: { selected: (n: number): string => `${n} selected` },
  status: {
    indexingPaused: 'Indexing paused',
    indexingProgress: (examined: number, total: number): string => `Indexing ${examined} of ${total} records`,
    reparseCount: (n: number): string => `${n} sessions can be re-parsed with a newer parser`,
    updateReady: (version: string): string => `viewsesh ${version} is ready to install`,
    syncedWarning: 'This library is in a synced folder: a sync client can damage it.',
    unknownWarning: 'This library is in a location of unknown kind: it may be synced or on a network.',
    libraryFrom: (variable: string): string => `Location set by ${variable}`,
    hashMismatch: (n: number): string => `${n} records no longer match the hash stored at ingest`,
  },
  search: {
    exact: 'Exact matches',
    other: 'Other matches',
    lateReady: 'Results by meaning ready',
    noMatch: (methods: string): string => `no match by ${methods}`,
    count: (n: number, methods: string): string => `${n} results by ${methods}`,
    noSession: 'none',
    results: 'Search results',
  },
  settings: {
    title: 'Settings',
    library: 'Library',
    appearance: 'Appearance',
    layout: 'Layout',
    time: 'Time',
    band: 'Provenance band',
    updates: 'Updates',
    search: 'Search',
    confirmedLocations: 'Confirmed synced or unknown locations',
    zoom: 'Zoom',
    'panes.library': 'Show the library pane',
    'panes.detail': 'Show the detail panel',
    'panes.statusBar': 'Show the status bar',
    displayZone: 'Display time zone',
    'band.on': 'Show the provenance band',
    'band.fields': 'Band fields',
    'band.edge': 'Band edge',
    'band.density': 'Band density',
    'search.semantic': 'Search by meaning',
    'search.nearSpellings': 'Match near spellings',
    'search.indexingPaused': 'Pause indexing',
    'search.indexWorkers': 'Index workers',
    alpha: 'alpha',
    reset: (label: string): string => `${label} was reset to its default`,
    confirmRestore: (section: string): string => `Restore the default ${section} settings?`,
    libraryFolder: 'Library folder:',
    confirmedCount: (n: number): string => `${n} confirmed location${n === 1 ? '' : 's'}`,
    confirmClear: 'Clear the confirmed locations? viewsesh asks again before it opens a library in a synced or unknown location.',
  },
  about: {
    version: 'Version',
    buildHash: 'Build hash',
    updateMode: 'Update mode',
    updateModeSource: 'Set by',
    lastCheck: 'Last check',
    never: 'never',
    licence: 'Licence',
    licenceName: 'MIT',
    contact: 'Contact',
    repository: 'Source',
  },
  record: {
    harness: 'Harness',
    transcript: 'Transcript',
    locator: 'Locator',
    recordHash: 'Record hash',
    sessionContentRoot: 'Session content root',
    goTo: 'Go to Record…',
    query: 'Locator or record hash',
    noneMatch: 'No record matches',
    manyMatch: (n: number): string => `${n} records match`,
  },
  docs: { methodology: 'Methodology', preserving: 'Preserving Agent Sessions', standIn: 'Stand-in summary' },
});

/** First-run notices, each shown before any other view (RFC-0001 REQ-UI-010, 017, 115 to 118, 121; RFC-0010 REQ-UPD-005; RFC-0013 "Location checks", "Backups and indexers"). */
export const FIRST_RUN_NOTICES: readonly FirstRunNotice[] = deepFreeze([
  {
    id: 'retention',
    text: 'Some agent harnesses delete local sessions on their own. Claude Code deletes them after 30 days by default through its cleanupPeriodDays setting; sessions started or continued in Claude Desktop or Cowork are exempt by default. For Cursor agent CLI, Antigravity and Codex CLI the retention is unknown. The Preserving agent sessions document explains how to keep them.',
  },
  { id: 'unencrypted', text: 'The library is unencrypted and may be backed up by the operating system.' },
  {
    id: 'indexers',
    text: "What each operating system may still back up or index: on macOS, Spotlight may index the file names and sizes of the library and viewsesh's other files and extracts no text from them; on Windows, File History and Windows Backup skip a library in its default place and back up a library placed in a backed-up folder whole; on Linux, Ubuntu's backup tool skips the search indexes and GNOME's file search skips the library.",
  },
  { id: 'live-copy', text: 'A copy of the library taken while viewsesh runs may not open.' },
  { id: 'handover', text: 'A hand-over is the supported copy of the library.' },
  {
    id: 'sync-damage',
    text: 'A sync client can damage a library in a folder it syncs: it can copy the database mid-write, leaving a copy that does not open, and replace files with placeholders.',
  },
  {
    id: 'undetected-sync',
    text: 'viewsesh does not detect the folders of Dropbox, Box and Google Drive for desktop on Windows and Linux, or in older macOS places such as ~/Dropbox: a library there gets no confirmation, and the same risk applies.',
  },
  {
    id: 'updates',
    text: 'viewsesh checks GitHub for updates. Each check shows GitHub your IP address, the time and that a copy of viewsesh is checking; a download also shows the new version, platform, architecture and install route. To turn checks off, choose Settings > Updates > Off.',
  },
]);

const firstLine = (s: string): string => (s.split(/\r?\n/, 1)[0] ?? '').trim();
/** Formats an error as item, what happened and what to do, first lines only (REQ-UI-209). @pre Non-empty fields. @post `${item}: ${happened}. ${action}` with no stack frame. @undefinedBehaviour Throws when a forbidden integrity term remains (REQ-UI-104). */
export function formatAppError(e: Readonly<{ kind: 'file' | 'session' | 'setting'; item: string; happened: string; action: string }>): string {
  const text = `${e.item}: ${firstLine(e.happened).replace(/\.$/, '')}. ${firstLine(e.action)}`;
  assertClaimsDiscipline(text);
  return text;
}

const NOTICE_AFTER_MS = 90 * 24 * 60 * 60 * 1000;
/** Says the build is old once more than 90 days have passed since its build date, with no network access (REQ-UI-039). @pre ISO 8601 instants. @post A notice naming the build date, or `null`. @undefinedBehaviour An unparsable instant gives `null`. */
export function formatBuildAgeNotice(buildDateIso: string, nowIso: string): string | null {
  return Date.parse(nowIso) - Date.parse(buildDateIso) > NOTICE_AFTER_MS
    ? `This build is from ${buildDateIso.slice(0, 10)}, more than 90 days ago: a newer version may be available.`
    : null;
}

const PHRASE = 'designed and tested against WCAG 2.2 AA';
/** Checks accessibility wording (REQ-UI-237). @pre `text` string. @post Returns when the text claims no conformance and, if it names accessibility or WCAG, says it is designed and tested against WCAG 2.2 AA. @undefinedBehaviour Throws `Error` otherwise. */
export function assertAccessibilityWording(text: string): void {
  if (/conform|complian/i.test(text)) throw new Error(`REQ-UI-237: a conformance claim. Action: say "${PHRASE}" and how it is tested.`);
  if (/accessib|wcag/i.test(text) && !text.includes(PHRASE)) throw new Error(`REQ-UI-237: accessibility wording lacks "${PHRASE}". Action: add it.`);
}
