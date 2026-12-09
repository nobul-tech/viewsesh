// Shared result types of the repository checks (RFC-0008: "a check" is a
// test in the tools/repo-check workspace that `npm run check` runs).

/** One problem a check found. */
export interface Finding {
  /** The requirement ID the finding breaks, for example `REQ-BLD-002`. */
  req: string;
  /** The repository-relative POSIX path of the file the finding is about. */
  path: string;
  /** What is wrong, naming the file, edge, value or workspace. */
  message: string;
}

/** What a check returns for one repository root. */
export interface CheckResult {
  findings: Finding[];
  /** What the check inspected: repository-relative POSIX paths. */
  checked: string[];
}
