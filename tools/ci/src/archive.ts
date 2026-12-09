// Lists and reads members of the tar.gz and zip archives that pinned tools
// ship in, with Node built-ins only (RFC-0008, REQ-BLD-091). Stub for the
// red tests: each function returns a neutral value until the code commit.

export type ArchiveKind = 'tar.gz' | 'zip';

/** 'tar.gz' for names ending .tar.gz or .tgz, 'zip' for .zip, else undefined (case-insensitive). */
export function archiveKind(_name: string): ArchiveKind | undefined {
  return undefined;
}

/** Member paths in archive order (directories included, with their trailing slash as stored). */
export function listMembers(_archive: Uint8Array, _kind: ArchiveKind): string[] {
  return [];
}

/** The bytes of `member`, or undefined when the archive has no such member. Throws on a malformed archive. */
export function readMember(_archive: Uint8Array, _kind: ArchiveKind, _member: string): Uint8Array | undefined {
  return undefined;
}
