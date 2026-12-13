/** Single regular file entry on disk passed to the streaming deterministic ZIP writer. */
export type ZipFileEntryInput = Readonly<{ name: string; filePath: string }>;
/** Options controlling export-folder confinement, fixed UTC DOS timestamp, and Zip64 thresholds (REQ-SEC-251, REQ-SEC-260). */
export type DeterministicZipOptions = Readonly<{
  exportFolderName: string;
  utcStamp: string;
  zip64Threshold?: number;
  zip64EntryThreshold?: number;
  mode?: number;
}>;

/** Validates that a zip entry name is a regular ASCII relative path strictly confined under `exportFolderName` (REQ-SEC-250, REQ-SEC-251).
 * @pre `entryName` and `exportFolderName` are strings.
 * @post Returns silently iff valid.
 * @undefinedBehaviour Throws `RangeError` on invalid paths. */
export function validateZipEntryName(_entryName: string, _exportFolderName: string): void {}

/** Streams a deterministic ZIP directly to `outPath` (RED stub).
 * @pre `outPath` does not exist.
 * @post Returns byte length.
 * @undefinedBehaviour Rejects on invalid inputs. */
export async function writeDeterministicZipStream(
  _outPath: string,
  _entries: readonly ZipFileEntryInput[],
  _options: DeterministicZipOptions,
): Promise<number> {
  return 0;
}
