# GitHub attestation Action tool evaluation: `actions/attest`

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of GitHub's
artifact attestation Action, approved at the Phase 2 gate by explicit
exception (D7141-119), at the version and commit SHA a pull request should
pin, so the pull request that adds `release.yml` can cite it (REQ-SEC-151,
REQ-SEC-153, D7141-080; RFI 9deb-3-1). **Scope**: `actions/attest` v4.2.2
and its wrapper `actions/attest-build-provenance`: facts, the age rule,
advisories, token permissions, the pin, the public transparency-log write
and the Phase 2 test. NOT `release.yml` itself. NOT the SBOM tool
([npm-sbom.md](npm-sbom.md)). NOT `gh` ([gh.md](gh.md)). **Audience**: The
commander, at the Phase 2 gate, and the agent that writes `release.yml`.

v1.0 (2026-12-09), mission 305f-1-records-ci.
v1.1 (2026-12-09): independent doc review 305f-1-docrev-2 (the human
commit count re-read from S6; what the workflow copy leaves out; long
commands as code blocks; wording and layout).
v1.2 (2026-12-09), mission 305f-1-records-ci: D7141-093 named all three
Actions; an unsourced claim about the wrapper's use removed.
v1.3 (2026-12-09), mission 305f-7-records-v2: approved by explicit
exception (RFI 7141-98); the Phase 2 test ran at the commander's word
(RFI 7141-99) and passed, in CI and verified on macOS arm64; the Status,
"Verdict", "Advisories", the disclosure, "Platforms", "Recommended
method" and "Phase 2 test" say so (S16).
v1.4 (2026-12-09): independent doc review 305f-7-docrev-attest (the
RFC-0008 bullet and the disclosure's hard block record the approval; the
D7141-070 bullet and the re-pin step agree; the workflow header and the
run's times described as the log shows them; "Platforms" rewrapped).
v1.5 (2026-12-12), mission 717a-17-accept-rfcs: updates Status to cite
recorded decisions D7141-119 and D7141-120.
v1.6 (2026-12-12): independent doc review 39bc-5-docrev-toolevals (Intent
updated for D7141-119; Verdict, "Use in viewsesh", "Advisories",
disclosure, "Recommended method" and "Phase 2 test" cite D7141-119 and
D7141-120 alongside RFIs 7141-98 and 7141-99; version block joined).

Status: approved by explicit exception for the advisories in the npm
packages the Action locks (D7141-119, RFI 7141-98; the commander,
2026-12-09: "98) approved"; section "Advisories"). Phase 2 test: passed on
2026-12-09 (D7141-120, RFI 7141-99; the commander: "99) approved, we can
do more if needed"): run 48400269212 of the spike workflow on
`ubuntu-24.04` attested one generated file, wrote public transparency-log
entry 4316975267, and `gh` 2.106.0 verified it there and again on macOS
arm64 (section "Phase 2 test").

## Verdict

Approved by explicit exception (D7141-119, RFI 7141-98), and the Phase 2
test passed (D7141-120, RFI 7141-99). `actions/attest` is GitHub's own
Action (the verified `actions` organization, MIT), the documented way to
produce the "GitHub artifact attestation (SLSA provenance)" REQ-SEC-153
names, and it also attests SBOMs. No advisory names the Action. But its
lockfile holds 52 published advisories in 9 npm packages it ships, one
critical (`cross-spawn`, Windows only) and 27 high (section "Advisories"),
and no later release fixes them. Pin v4.2.2 by SHA; prefer it to
`actions/attest-build-provenance`, which its own README now calls a
wrapper (section "Alternatives").

## Use in viewsesh

- RFC-0008 "CI workflows": `release.yml` writes "checksums, SBOMs and
  attestations (REQ-SEC-153)" after the smoke runs, and the pinned
  attestation Action is a setup step exempt from REQ-BLD-030 (S11).
- REQ-SEC-153: each release publishes `SHA256SUMS`, "a GitHub artifact
  attestation (SLSA provenance) and an SBOM"; its test plan runs
  `gh attestation verify` in a release dry run (S11). REQ-BLD-066 points
  users of unsigned artifacts to `SHA256SUMS` and the attestations.
- RFC-0008 "Still needed": the attestation Action of `release.yml` needs
  this record and the commander's approval first (D7141-080, P13); he
  gave it by explicit exception (D7141-119, RFI 7141-98).
- Research 7141-5 chose `actions/attest-build-provenance` v4.2.2 "for
  every release asset" and the SBOM (sections 3 and 4.2); this record
  chooses `actions/attest` at the same version instead, as the wrapper's
  README now advises (section "Alternatives"; S15).
- D7141-009: MIT. D7141-080: the age rule and D7141-070's exception cover
  Actions.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Pinned release | v4.2.2, published 2026-08-04T20:36:29Z, immutable release | S1 |
| Age on 2026-12-09 (REQ-SEC-151) | 127 days; 30 days old since 2026-09-03T20:36:29Z | S1 |
| Tag and commit | lightweight tag on commit `1e69f48acb82d1966a394da916b4c1698aa569d6` (committed 2026-08-04T20:34:36Z); in the history of `main` (`compare`: `ahead`, `behind_by` 0) | S2, S3 |
| Newest release | v4.2.2; `main` is 31 commits ahead, unreleased (last commit 2026-11-06) | S1, S3, S6 |
| Release notes of v4.2.2 | three dependency bumps (`@sigstore/oci` 0.7.2, `brace-expansion`, `ip-address` 10.4.0); no security fix named | S1 |
| Runtime | `node24`, `main: ./dist/index.js` | S4 |
| Licence | MIT | S5 |
| Publisher | organization `actions` ("GitHub Actions"), verified on GitHub, created 2018-10-10 | S5 |
| Adoption | 198 stars, 66 forks; the wrapper `actions/attest-build-provenance` 1,071 stars, 862 forks | S5 |
| Maintainers (commits) | `bdehamer` 104, `ejahnGithub` 13, `malancas` 4, five others 6 (humans, 127 in all); `dependabot[bot]` 205 | S6 |
| Security policy | none in the repository's community profile; private vulnerability reporting on; no repository advisory | S7 |
| Advisories naming the Action | none (also none for the wrapper) | S8 |
| Advisories in its locked npm packages | 52 in 9 packages (134 non-dev packages checked); 2 more listed are withdrawn | S9 |
| Token permissions the README requires | `id-token: write`, `attestations: write`, and `artifact-metadata: write` for storage records, which only `push-to-registry` creates | S10 |
| Attestation modes | provenance (default, SLSA build provenance), SBOM (`sbom-path`, SPDX or CycloneDX JSON up to 16 MB), custom predicate | S10 |
| Where the signature goes on a public repository | "the public-good instance of Sigstore" (S10); GitHub: "written to an immutable transparency log that is publicly readable on the internet" (S12) | S10, S12 |
| Who else pins this commit | `cli/cli`'s `deployment.yml` at v2.106.0 attests its release archives with `actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4.2.2` | S13 |

GitHub's documentation, quoted (S12, read 2026-12-09):

> Public repositories that generate artifact attestations use the
> Sigstore Public Good Instance. A copy of the generated Sigstore bundle
> is stored with GitHub and is also written to an immutable transparency
> log that is publicly readable on the internet.

The README (S10) adds: "If the repository initiating the GitHub Actions
workflow is public, the public-good instance of Sigstore will be used to
generate the attestation signature. If the repository is private/internal,
it will use the GitHub private Sigstore instance."

## Advisories

Every non-dev package of `package-lock.json` at the pinned commit,
against GitHub's advisory database (S9). The Action bundles its code in
`dist/index.js`; whether each package is bundled and reached was not
checked.

| Package (locked version) | Advisories (severity) | First patched |
|--------------------------|-----------------------|---------------|
| `tar` 7.5.21 | GHSA-5qxq-cgm8-6j7r, GHSA-343g-5v7x-x325, GHSA-9239-v992-p74f, GHSA-xm6h-2993-3ch9, GHSA-9hmx-4f52-v64x, GHSA-wpwg-r92p-fjjh, GHSA-rgjp-p5j7-w36x, GHSA-qv2w-fc3h-pm27, GHSA-mpg7-vg3p-wc3m, GHSA-ffhw-4r4q-5cwv, GHSA-7c32-79xj-j3jp, GHSA-ph3c-p786-j4rp, GHSA-mhqm-9wj8-w7r4, GHSA-jmj2-9c5q-vw73, GHSA-hqgx-p3r3-2cfg, GHSA-gvrf-jx37-rjv5, GHSA-4pf9-5fpx-xmr6, GHSA-3wwj-8j6r-q339 (high); GHSA-p96f-8xj2-g85p (medium); published 2026-12-02 to 12-07 | 8.0.0 (GHSA-7c32-79xj-j3jp: 8.0.2; GHSA-ph3c-p786-j4rp: 7.5.24) |
| `undici` 6.25.0 | GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm, GHSA-xjj6-f33q-929c, GHSA-rfgv-xxqx-mfg5, GHSA-vxpw-j846-p89q (high); GHSA-9fm3-97px-rjf6, GHSA-4qv8-2p9j-2685, GHSA-3wwx-pv8p-q78v, GHSA-m8rv-5g2x-5cg5, GHSA-v3r7-h72x-cjcm, GHSA-8xcm-r25x-g524, GHSA-p88m-4jfj-68fv (medium); GHSA-r53p-7pc4-xj5r, GHSA-g8m3-5g58-fq7m, GHSA-35p6-xmwp-9g52 (low) | 6.29.1 for all on the 6.x line |
| `cross-spawn` 7.0.6 | GHSA-ghv9-86vm-4v8m (critical), GHSA-w3gc-668g-rf8f, GHSA-m6qr-m48x-3xhh (high): command and argument injection on Windows | 7.1.0, 7.1.1 |
| `ip-address` 10.4.0 | GHSA-rxp7-6hxx-x8q5, GHSA-j6r3-76f7-8jcv, GHSA-h3mg-xc3c-68pw, GHSA-rpw4-54j3-4h4q, GHSA-2vr4-cq9g-pvrc (medium) | 10.7.4 |
| `brace-expansion` 2.1.4, 5.0.9 | GHSA-6j4f-fj2g-mc7p, GHSA-qhr7-859c-m2p7 (high); GHSA-q2hr-2g5m-vwhr (medium) | 2.1.7, 5.0.12 |
| `glob` 10.5.0, 13.0.6 | GHSA-c6wh-w8c3-cv3g, GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c (13.0.6 only) (medium) | 13.0.7, 14.0.6 |
| `minimatch` 9.0.9, 10.2.5, 10.2.6 | GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249 (medium) | 11.0.1, 11.0.8 |
| `@sigstore/core` 2.0.0 | GHSA-jfc7-64v2-mr8c (medium), "DSSE payloadType type-binding failure", published 2026-06-26, before v4.2.2 | 3.2.1 |
| `csv-parse` 7.0.1 | GHSA-8cw4-87c7-c6xx (medium) | 7.0.2 |

- Withdrawn, not counted: GHSA-ch52-4w7c-c8xp (`http-cache-semantics`)
  and GHSA-p3hm-x653-5rc6 (a duplicate for `ip-address`).
- By severity: 1 critical, 27 high, 21 medium, 3 low.
- Later code (S9): the lockfile of `main` still holds `@sigstore/core`
  2.0.0, `cross-spawn`, `glob`, `minimatch`, `tar` 7.5.21 and `undici`
  6.25.0 with their advisories (50 hits, 2 of them withdrawn); only
  `brace-expansion`, `csv-parse` and `ip-address` moved. No release fixes
  any of them.
- Reachability, from the advisory summaries only and not verified in the
  code: `cross-spawn`'s three need Windows, and viewsesh runs the Action
  on Linux (section "Platforms"); `tar`'s need a hostile archive;
  `undici`'s need a hostile server or response, where the Action talks to
  GitHub and Sigstore hosts; `@sigstore/core`'s concerns checking a DSSE
  envelope's payload type, which viewsesh's verification does with `gh`
  instead.
- The Action is now approved (D7141-119, RFI 7141-98), so D7141-070 allows
  a v4 patch or minor release whose notes or an advisory name a fix for
  these advisories before it is 30 days old, but none exists.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories, in the npm packages the Action locks (section
"Advisories"). No other: GitHub's verified organization, an active
repository, not a fork, not a typosquat, and permissions that each have
a stated use.

Yellow flags, in the criteria's disclosure format:

> I'd suggest `actions/attest` v4.2.2 for this, but note:
>
> - Hard block: 52 published advisories, 1 critical and 27 high, in the
>   npm packages it locks; approval needed the commander's explicit
>   exception, as D7141-093 gave checkout and the setup Actions, and he
>   gave it (D7141-119, RFI 7141-98; S9)
> - Yellow flag: low adoption, 198 stars (under 500); its wrapper has
>   1,071 (S5)
> - Yellow flag: one maintainer writes most human commits (`bdehamer` 104
>   of 127), mitigated by GitHub's `actions` organization owning it (S6)
> - Note: on this public repository every run writes the attestation to
>   Sigstore's public, immutable transparency log (S12); that is the
>   purpose for releases, and the reason the Phase 2 test waited for the
>   commander, who allowed it (D7141-120, RFI 7141-99)
> - Note: it needs `id-token: write` and `attestations: write`, so it
>   belongs only in the release job, never in a job a fork can trigger
>   (REQ-SEC-152)
>
> Want to proceed, or should I look for alternatives?

## Install method

An Action has one install method: a `uses:` line naming its full commit
SHA, with the version as a comment, which GitHub-hosted runners fetch at
run time (REQ-SEC-152). Nothing is installed on a workstation;
`gh attestation verify` is the verifier ([gh.md](gh.md)).

The SHA was resolved on 2026-12-09 (S2, S3):

- `gh api repos/actions/attest/git/ref/tags/v4.2.2` returns an object of
  type `commit`: the tag is lightweight, and its SHA is the pin.
- `gh api repos/actions/attest/commits/v4.2.2` returns the same SHA.
- `gh api repos/actions/attest/compare/<sha>...main` reports `ahead`,
  `behind_by` 0: the pin is in the Action's own history.

### Platforms

The Action runs only on GitHub-hosted runners (REQ-BLD-081). viewsesh
runs it in one Linux job of `release.yml`, over the release's assets
(section "Recommended method"); its `action.yml` declares a `node24`
Action with no OS-specific step (S4), and the README names no OS limit
(S10). Verification runs wherever `gh` runs.

| OS | Action in CI | Verification with `gh attestation verify` | Evidence |
|----|--------------|------------------------------------------|----------|
| macOS | not used | gh 2.106.0 builds for darwin ([gh.md](gh.md)) | passed on macOS arm64, Darwin 27.0.0, 2026-12-09: for `gh` 2.106.0's Linux archive attested by this pin (gh 2.106.1 as verifier), and for the Phase 2 run's attestation (gh 2.106.0 as verifier); section "Phase 2 test" |
| Windows | not used | gh 2.106.0 builds for windows ([gh.md](gh.md)) | not run |
| Linux | `ubuntu-24.04` (x64), the planned release job | gh 2.106.0 `linux_amd64`, SHA-256 pinned | passed: Phase 2 run 48400269212, image 20261129.29.1, 2026-12-09 (section "Phase 2 test") |

## Recommended method

In `release.yml`, in one Linux job after the assets and `SHA256SUMS`
exist, and in no job a pull request can start:

```yaml
permissions:
  contents: read
  id-token: write # the OIDC token Sigstore's certificate authority needs
  attestations: write # store the attestation through the attestations API
steps:
  - name: Attest the release assets (SLSA provenance)
    uses: actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4.2.2
    with:
      subject-checksums: SHA256SUMS
```

- `subject-checksums` reads the shasum format of `SHA256SUMS` (S10), so
  one attestation covers every artifact REQ-SEC-153 checksums, by the
  same digests.
- SBOMs: one more step per shipped workspace, with `sbom-path` naming
  that workspace's SPDX or CycloneDX JSON (up to 16 MB, S10) and the
  workspace's artifacts as subjects. The SBOM sizes and the subject
  lists were not worked out here; `release.yml`'s pull request does that.
- No `artifact-metadata: write`: storage records need
  `push-to-registry`, which viewsesh does not use (S10).
- The release dry run of REQ-SEC-153's test plan verifies each asset
  with:

  ```sh
  gh attestation verify <asset> --repo nobul-tech/viewsesh \
    --signer-workflow nobul-tech/viewsesh/.github/workflows/release.yml \
    --deny-self-hosted-runners
  ```

  A dry run that attests also writes to the public log; the commander's
  approval of the Phase 2 entry allows more ("99) approved, we can do
  more if needed", D7141-120, RFI 7141-99).
- Re-pin when a release that fixes the advisories is 30 days old, or
  sooner under D7141-070 (section "Advisories"); Dependabot's
  `github-actions` updates open that pull request (D7141-094). None
  exists on 2026-12-09.

## Phase 2 test

For an Action the Phase 2 test is a workflow run on GitHub's runners.
The test attests one generated file and verifies it with `gh`; it is
committed as `.github/workflows/spike-305f-1-attest.yml` on branch
`spike/305f-1-attest` (commit `c689138`, off `main` at `346b9bd`), whose
`push` trigger runs it. The branch is never merged and has no pull
request.

The run writes a public transparency-log entry, so it waited for the
commander's approval (given: D7141-120, RFI 7141-99). The entry holds the
generated file's SHA-256 and the signing certificate, which names the
repository, workflow, branch, commit and run (S12; the certificate fields
of S13's run). All of these are public already, but the entry cannot be
removed.

No route without a public write exists for this repository: private
repositories use GitHub's own Sigstore instance with no transparency log
(S12), but artifact attestations in private repositories need GitHub
Enterprise Cloud (S10), and the `nobul-tech` organization is on the Free
plan (S14). The Action has no dry-run input (S4).

- Pass: the job succeeds; the attest step prints an attestation URL;
  `gh` 2.106.0 passes its SHA-256 check; `gh attestation verify` passes
  through the attestations API and offline from the bundle, with
  predicate type `https://slsa.dev/provenance/v1` and one
  transparency-log entry; and it fails for the changed file.
- Fail: any step fails.

The workflow as committed, less two comments: the header, which held the
run for the commander's approval, and the one above the gh step, which
cites [gh.md](gh.md) and D7141-113.

```yaml
name: spike-305f-1-attest

on:
  push:
    branches: [spike/305f-1-attest]

permissions: {}

concurrency:
  group: spike-305f-1-attest-${{ github.ref }}
  cancel-in-progress: false

jobs:
  attest:
    name: attest and verify
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
      id-token: write # the OIDC token Sigstore's certificate authority needs
      attestations: write # store the attestation through the attestations API
    steps:
      - name: Generate the subject
        id: subject
        env:
          COMMIT: ${{ github.sha }}
        run: |
          mkdir "$RUNNER_TEMP/spike"
          printf 'viewsesh attestation spike 305f-1 at %s\n' "$COMMIT" > "$RUNNER_TEMP/spike/subject.txt"
          sha256sum "$RUNNER_TEMP/spike/subject.txt"
          echo "path=$RUNNER_TEMP/spike/subject.txt" >> "$GITHUB_OUTPUT"
      - name: Attest (SLSA provenance)
        id: attest
        uses: actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 # v4.2.2
        with:
          subject-path: ${{ steps.subject.outputs.path }}
      - name: Install gh 2.106.0 (SHA-256 pinned)
        env:
          GH_CLI_VERSION: "2.106.0"
          GH_CLI_SHA256: "a476449fa9625413c54a3734eded62e9e480e49f421ff08e7f3b3879c059a033"
        run: |
          curl -fsSLo "$RUNNER_TEMP/gh.tar.gz" \
            "https://github.com/cli/cli/releases/download/v${GH_CLI_VERSION}/gh_${GH_CLI_VERSION}_linux_amd64.tar.gz"
          echo "${GH_CLI_SHA256}  $RUNNER_TEMP/gh.tar.gz" | sha256sum --check --strict
          mkdir "$RUNNER_TEMP/gh-cli"
          tar -xzf "$RUNNER_TEMP/gh.tar.gz" -C "$RUNNER_TEMP/gh-cli" --strip-components=2 "gh_${GH_CLI_VERSION}_linux_amd64/bin/gh"
          "$RUNNER_TEMP/gh-cli/gh" --version
          echo "$RUNNER_TEMP/gh-cli" >> "$GITHUB_PATH"
      - name: Verify (attestations API, then the bundle offline)
        env:
          GH_TOKEN: ${{ github.token }}
          SUBJECT: ${{ steps.subject.outputs.path }}
          BUNDLE: ${{ steps.attest.outputs.bundle-path }}
          REPO: ${{ github.repository }}
          REF: ${{ github.ref }}
          ATTESTATION_URL: ${{ steps.attest.outputs.attestation-url }}
        run: |
          echo "attestation: $ATTESTATION_URL"
          gh attestation verify "$SUBJECT" --repo "$REPO" \
            --signer-workflow "$REPO/.github/workflows/spike-305f-1-attest.yml" \
            --source-ref "$REF" --deny-self-hosted-runners
          gh attestation verify "$SUBJECT" --repo "$REPO" --bundle "$BUNDLE" \
            --signer-workflow "$REPO/.github/workflows/spike-305f-1-attest.yml" \
            --source-ref "$REF" --deny-self-hosted-runners --format json \
            --jq '.[] | {predicateType: .verificationResult.statement.predicateType, tlog: [.attestation.bundle.verificationMaterial.tlogEntries[]?.logIndex], timestamps: [.verificationResult.verifiedTimestamps[].type]}'
      - name: Verify fails for a changed subject
        env:
          GH_TOKEN: ${{ github.token }}
          SUBJECT: ${{ steps.subject.outputs.path }}
          REPO: ${{ github.repository }}
        run: |
          printf 'changed\n' >> "$SUBJECT"
          if gh attestation verify "$SUBJECT" --repo "$REPO"; then
            echo "::error::verification passed for a changed subject"
            exit 1
          fi
          echo "verification failed for the changed subject, as expected"
```

zizmor 1.32.0 (`--offline --persona pedantic`) reports no findings and
actionlint 1.7.12 prints nothing for it, on macOS arm64.

### Result, run 48400269212

Mission 305f-7-records-v2 pushed the branch, at `c689138` unchanged, on
2026-12-09 at 20:39Z, after the commander's "99) approved, we can do more
if needed" (RFI 7141-99). The run (S16):
<https://github.com/nobul-tech/viewsesh/actions/runs/48400269212>.

- Job `attest and verify` passed on `ubuntu-24.04` image 20261129.29.1;
  its log runs from 20:40:03Z to 20:40:22Z, and its group
  `GITHUB_TOKEN Permissions` lists `Attestations: write`,
  `Contents: read` and `Metadata: read`.
- The subject's SHA-256:
  `ed54c359f8566e3723261b437c12663bbbb57d47be2e8077caa812150556cf2a`.
- The attest step logged "Attestation signed using certificate from
  Public Good Sigstore instance", then "Attestation signature uploaded
  to Rekor transparency log", log index 4316975267
  (<https://search.sigstore.dev?logIndex=4316975267>), and the
  attestation <https://github.com/nobul-tech/viewsesh/attestations/78879491>.
- `gh` 2.106.0: the hash check printed `OK`; `--version` printed
  `gh version 2.106.0 (2026-11-25)`.
- `gh attestation verify` through the attestations API exited 0; from
  the bundle (`--bundle`) it printed
  `{"predicateType":"https://slsa.dev/provenance/v1","timestamps":["Tlog"],"tlog":["4316975267"]}`.
  Whether `gh` fetched Sigstore's trust root over the network for the
  bundle check was not read.
- The changed subject failed to verify (HTTP 404: no attestation for
  its digest), as expected.

Verified again on macOS arm64 (Darwin 27.0.0) at 20:47Z, with `gh`
2.106.0 from its release zip, downloaded into a new empty directory and
checked against [gh.md](gh.md)'s SHA-256 (`OK`), over the subject
rebuilt from the workflow's `printf` and the commit SHA (the same
SHA-256), with `--repo nobul-tech/viewsesh`, `--signer-workflow` naming
the spike workflow, `--source-ref refs/heads/spike/305f-1-attest` and
`--deny-self-hosted-runners` (S16):

- Through the attestations API: exit 0; one attestation, predicate type
  `https://slsa.dev/provenance/v1`, OIDC issuer
  `https://token.actions.githubusercontent.com`, signer
  `https://github.com/nobul-tech/viewsesh/.github/workflows/spike-305f-1-attest.yml@refs/heads/spike/305f-1-attest`,
  log index 4316975267, a verified timestamp of type `Tlog`.
- `gh attestation download`, then the same check with `--bundle`: exit
  0.
- `--signer-workflow` naming `ci.yml`: fails, as expected.
- The changed subject: fails (HTTP 404), as expected.

Every Pass condition above held.

### Read-only half, run

Mission 305f-1-records-ci verified, on macOS arm64 (Darwin 27.0.0) on
2026-12-09, an attestation that this Action at this pin made in
`cli/cli`'s release workflow (S13), with no write of its own:

- Downloaded `gh_2.106.0_linux_amd64.tar.gz` from the `cli/cli` v2.106.0
  release into a new empty directory; its SHA-256,
  `a476449fa9625413c54a3734eded62e9e480e49f421ff08e7f3b3879c059a033`,
  equals [gh.md](gh.md)'s pin.
- With the local gh 2.106.1, this command exited 0:

  ```sh
  gh attestation verify <file> --repo cli/cli \
    --signer-workflow cli/cli/.github/workflows/deployment.yml
  ```

  The JSON result: one attestation, predicate type
  `https://slsa.dev/provenance/v1`, certificate issued by
  `sigstore-intermediate` (`O=sigstore.dev`, the public-good instance)
  for the OIDC issuer `https://token.actions.githubusercontent.com`,
  signer `cli/cli/.github/workflows/deployment.yml@refs/heads/trunk`, one
  public transparency-log entry (log index 4113215946, kind `dsse`), and
  a verified timestamp of type `Tlog`.
- The same file with `--signer-workflow` naming another workflow: exit
  non-zero, as expected.

This shows the verifier side and the public log entry a public
repository's attestation gets; it does not show this repository's token
permissions or the Action's signing step, which run 48400269212 tested.

## Alternatives

- `actions/attest-build-provenance` v4.2.2
  (`4d101475d8b20a2381f78447822ac1eab6504dd8`, published
  2026-08-06T19:59:04Z, MIT): a composite Action whose one step is
  `actions/attest@508db95dd578ae2727ebd6217d5ba78e4fbda05d # v4.2.1`
  (S4). Its README: "As of version 4, actions/attest-build-provenance is
  simply a wrapper on top of actions/attest", and "new implementations
  should use actions/attest instead" (S10). It adds a layer and pins an
  older `actions/attest`; not chosen.
- Signing with `cosign` or another Sigstore client in a `run:` step:
  REQ-SEC-153 names a GitHub artifact attestation, which
  `gh attestation verify` checks through GitHub's attestations API; a
  hand-rolled client would need its own evaluation and the API upload.
  Not evaluated.
- Attesting in a private repository through GitHub's own Sigstore
  instance, with no public log: needs GitHub Enterprise Cloud (S10), and
  viewsesh is public from day 1 (D7141-010).
- The release attestation GitHub makes for an immutable release
  (research 7141-5, C10: "creating an immutable release automatically
  generates a release attestation"): a complement, not a replacement,
  since REQ-SEC-153 names SLSA provenance for the artifacts. Its contents
  were not read here (S15).

## Sources

Accessed 2026-12-09 (UTC).

- S1: `gh api "repos/actions/attest/releases?per_page=15"` and
  `gh api repos/actions/attest/releases/tags/v4.2.2`; the same for
  `actions/attest-build-provenance`
- S2: `gh api repos/actions/attest/git/ref/tags/v4.2.2` and
  `gh api repos/actions/attest/commits/v4.2.2`
- S3: `gh api repos/actions/attest/compare/1e69f48acb82d1966a394da916b4c1698aa569d6...main`
- S4: `action.yml` of `actions/attest` at the pinned commit and of
  `actions/attest-build-provenance` at
  `4d101475d8b20a2381f78447822ac1eab6504dd8`
  (`gh api repos/<repo>/contents/action.yml?ref=<sha>`)
- S5: `gh api repos/actions/attest`,
  `gh api repos/actions/attest-build-provenance` and `gh api orgs/actions`
- S6: `gh api repos/actions/attest/contributors` and
  `gh api repos/actions/attest/commits`
- S7: `gh api repos/actions/attest/community/profile`,
  `gh api repos/actions/attest/private-vulnerability-reporting` and
  `gh api repos/actions/attest/security-advisories`
- S8: `gh api "advisories?ecosystem=actions&affects=actions/attest"` and
  the same for `actions/attest-build-provenance` (none); the same query
  for `tj-actions/changed-files` returned its two advisories, so the
  query form works
- S9: every non-dev package of `package-lock.json` at the pinned commit
  and at `main`, queried with
  `gh api "advisories?ecosystem=npm&affects=<package>@<version>"`, by the
  script `lockscan.py` in the mission's scratch directory
  (`.scratch/session-305f-1/` of its worktree; not committed)
- S10: the READMEs at the pinned commits, read with chrome-devtools:
  <https://github.com/actions/attest/blob/1e69f48acb82d1966a394da916b4c1698aa569d6/README.md>
  and
  <https://github.com/actions/attest-build-provenance/blob/4d101475d8b20a2381f78447822ac1eab6504dd8/README.md>
- S11: [RFC-0008](../../../rfcs/0008-repository-build-release.md) "CI
  workflows", "Release artifacts" and "Still needed";
  [RFC-0004](../../../rfcs/0004-threat-model.md) REQ-SEC-151 to 153 and
  their test plan
- S12: GitHub Docs, "Artifact attestations",
  <https://docs.github.com/en/actions/concepts/security/artifact-attestations>
  (chrome-devtools), section "How GitHub generates artifact attestations"
- S13: `cli/cli` `.github/workflows/deployment.yml` at tag v2.106.0
  (`gh api repos/cli/cli/contents/.github/workflows/deployment.yml?ref=v2.106.0`),
  step "Attest release artifacts"; and the read-only verification run
  above, script `verify-gh-attestation.sh` and its log in the mission's
  scratch directory (not committed)
- S14: `gh api orgs/nobul-tech` (`plan.name`: `free`)
- S15: [research 7141-5](../../research/7141-5-oss-devops-plan.md)
  sections 2 (C9, C10), 3 (the "Build provenance" row) and 4.2 (the
  `actions/attest-build-provenance` row)
- S16 (v1.3): `nobul-tech/viewsesh` run 48400269212, read with
  `gh run view 48400269212 --log`; the local check, script
  `local-verify.sh` and its log in the mission's scratch directory
  (`.scratch/session-305f-7/` of the 305f-7-records-v2 worktree; not
  committed)
