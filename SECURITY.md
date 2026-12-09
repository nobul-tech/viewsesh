# Security policy

How to report a vulnerability in viewsesh, and how maintainers respond to a
leak of real data into this repository.

## Reporting a vulnerability

Report it through
[GitHub private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately)
on this repository, or by email to <info@nobul.tech>. Never open a public
issue for a vulnerability.

**Send a synthetic reproduction, never a real transcript**, by either channel.
Do not include any part of a real session: its text, file names, paths, IDs or
secrets. Build the smallest made-up input that shows the problem, with the
reserved values of the [fixture rules](fixtures/synthetic/README.md): the user
name `fixture-user`, email addresses at `example.com` and paths under
`/synthetic/viewsesh-fixture/`.

Include the viewsesh version or commit, your OS, the harness and its
version, the steps, what you expected and what happened.

We aim to acknowledge a report within 3 business days and to triage it
within 10. Confirmed issues are fixed in private, then disclosed in a
GitHub security advisory that credits the reporter unless they ask us not
to.

## Supported versions

viewsesh is pre-release and has no released version yet. Once releases
exist, security fixes go into the latest release.

## Scope

In scope: any threat in the [threat model](rfcs/0004-threat-model.md),
such as:

- transcript content that runs script or markup in the app or an export,
  or reaches the host from the renderer
- reads outside the folder the user chose, or writes inside it
- changes to stored data or an export that `viewsesh verify` does not
  report
- any network connection made by the CLI, or by the app other than its
  update process fetching updates from GitHub Releases, and any update the
  app installs that its signed update manifest does not name
  ([RFC-0010](rfcs/0010-updates.md))
- resource exhaustion from crafted input
- the supply chain: dependencies, GitHub Actions and release artifacts
- a real transcript or secret in this repository

Out of scope: malware running as the same OS user, physical access, a
compromised OS, and bytes a harness wrote wrong before ingest.

## Release verification

Each release will publish `SHA256SUMS`, a GitHub artifact attestation and
an SBOM for its artifacts (RFC-0004 REQ-SEC-153). Check a download
against `SHA256SUMS`, then run
`gh attestation verify <file> --repo nobul-tech/viewsesh`.

## For maintainers: real data leaked into the repository

A leak cannot be recalled from a public repository, so act at once:

1. Remove it from view: close the pull request, delete the branch, or
   delete the issue or comment. Editing a comment is not enough; GitHub
   keeps its edit history.
2. If it holds a secret, tell the owner to revoke or rotate it.
3. If it was pushed in a commit, follow GitHub's guide
   [Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository),
   including the request to GitHub Support to purge cached views and pull
   request references. Never put the leaked data in the support request.
4. Notify the people whose data leaked, as the maintainers' legal
   obligations require.
5. Record an incident that names the leak's path and cause but not its
   content, and add a guard rule or test that would have caught it.
