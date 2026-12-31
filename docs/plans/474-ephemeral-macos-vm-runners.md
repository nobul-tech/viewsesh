# Ephemeral macOS VM runners plan (#474)

This plan carries [#474][474] from design to qualified throwaway macOS
GitHub Actions runners on the maintainer's Apple-silicon Mac. The design
and its requirements live in Proposed [RFC-0043][rfc43]; the threat lives
in [RFC-0004][rfc4] T28; the evidence for the tool choice lives in the
[tool evaluation records](../engineering/tool-evaluations/README.md); the
rulings live in [decisions.md](../decisions.md). This plan holds only the
sequence and its open items. Move it to `docs/plans/completed/` once
[#474][474] closes (`REQ-PRC-100`, `D65ce-045`).

v1.2 (2026-12-31): records the passing review verification, so [#513][513]
closes with the design pull request, and aligns "Pending the commander" with
RFC-0043 "Unresolved questions". v1.1 (2026-12-31): records where the design
stands when its pull request pauses for the commander's review, the remaining
work in order with its issues, and every item pending the commander. v1.0
(2026-12-31): first version, written with the design pull request for
[#474][474].

## Where the design stands

- RFC-0043 is Proposed and binds nothing until the commander accepts it;
  its threat row is T28 in RFC-0004. Nothing is installed, registered or
  created on the maintainer's Mac, and no runner account, App or setting
  exists yet.
- The independent `rfc-reviewer` review ran six rounds, with open totals
  of 67, 75, 56, 30, 32 and 5. The fifth round reached the review's
  ceiling; `D2f16-025`, as extended, ruled one bounded sixth round and then
  one diff-only verification of that round's five wording fixes, which
  returned `VERDICT: pass`. The design pull request records the verdict
  under `## RFC review`.
- [#513][513] carried those five fixes and closes with the design pull
  request.
- The tool records evaluate Tart (chosen, `D2f16-005`), Anka (the paid
  fallback), UTM, Tartelet and VMware Fusion (excluded); the decisions run
  from `D2f16-005` to `D2f16-025` with `D1062-010`.

## Pending the commander

Each item but the first and the last sits in RFC-0043 "Unresolved
questions" with its suggested answer and the bring-up step it gates; none
is accepted.

- Acceptance of RFC-0043; the first `qualify` and `run` wait for it.
- Approval of the Tart and Softnet trial, and whether it covers later
  releases (bring-up step 5, [#505][505]).
- The qualification probe's listener on the host's addresses that are not
  globally routable, and leaving its globally routable addresses outside
  `REQ-VMR-024`, untested (before bring-up step 13).
- The registration key's residual risk, at the App's creation (bring-up
  step 7, [#506][506]).
- When VM jobs become required and report failures, suggested after 14
  days of `main` runs whose VM jobs match their GitHub-hosted twins.
- What starts the controller after a login or restart (due after bring-up
  step 13).
- Whether the `account` and `helper` setup steps may run in his
  administrator account (before bring-up step 2); if not, both become
  guide-only.
- The gateway ports the virtual network itself needs (before bring-up
  step 13); until he accepts them, bring-up stops at the first
  qualification.
- Whether his Mac is a laptop, which matters only if a roadblock under
  `D2f16-005` sends the work to Anka, whose free edition runs only on
  laptops (`D2f16-006` allows no spend).

## Open issues

- [#474][474] (this plan; v0.0): build automated infrastructure that
  provisions, wires, runs and decommissions throwaway macOS GitHub Actions
  runners on Apple-silicon Mac hardware. GitHub-hosted `xcode-27` runners
  failed to start within 15 minutes, and a persistent self-hosted runner on
  the maintainer's daily Mac would expose signing keys, credentials and
  transcripts.
- [#473][473] (v0.0; merged as #507, before this plan's design pull
  request): made the GitHub-hosted macOS legs of `platforms.yml` optional
  and non-alerting, added a pull-based local Mac check under its own
  credential-free account (`D2f16-013`), and recorded the two macOS runner
  decisions (`D1062-009`, `D1062-010`) in `docs/decisions.md`.
- [#486][486] (v0.0; blocks #474): makes the repository settings tool hold
  fork pull-request workflow approval at all outside contributors instead
  of first-time contributors, as `D2f16-008` requires before the first VM
  runner job.
- [#374][374] (v0.0): makes `platforms.yml` report a cancelled matrix job
  when the workflow itself fails.
- [#513][513] (v0.0; sub-issue of #474): fixes the five wording-only
  findings of the sixth RFC-0043 review round; their diff-only
  verification returned `VERDICT: pass` (`D2f16-025`), so it closes with
  the design pull request.
- [#504][504] (v0.0; sub-issue of #474): builds the `vm-runner setup`
  command and the static HTML setup guide of `REQ-VMR-028`, test-first,
  so each maintainer step runs automated after one authentication
  (`D2f16-024`).
- [#505][505] (v0.0; sub-issue of #474, blocked by #504): runs the Tart
  and Softnet trial with its four extra measurements and lands their
  version pins, once the commander approves the trial.
- [#506][506] (v0.0; sub-issue of #474, blocked by #504): creates the
  `viewsesh-runner` App and moves its key into the runner account's
  keychain by the guide, once the commander rules on the key's risk.
- [#483][483] (v0.0): one setup command, authenticated once, and an HTML
  guide for the account of #473's local check. The proposed shape (comment
  on #504) is one shared TypeScript setup tool and guide generator with a
  profile for each account, run alone or both after one authentication.

## Rulings

- `D2f16-005`: Tart is the hypervisor; VMware Fusion runs no macOS guest on
  Apple silicon; Anka only if Tart hits a roadblock.
- `D2f16-006`: Tart's licence is accepted for internal CI; one VM at a
  time; no spend.
- `D2f16-007`: a dedicated standard account, `viewsesh-vmhost`, kept logged
  in, runs the controller. It is separate from the credential-free account
  of [#473][473]'s local check, because this one holds the registration
  key and hypervisor access.
- `D2f16-008`: fork approval for all outside contributors; only `main`
  pushes, schedules and manual runs reach the VM runners.
- `D2f16-009`: the maintainer's Mac hosts the VMs, and GitHub's own Actions
  dispatch delivers each job, with no inbound connection to the Mac.
- `D2f16-015`: a second GitHub App, `viewsesh-runner`, registers the
  runners; its key lives only in the runner account.
- `D2f16-018`: the design lives in Proposed RFC-0043, its security
  requirements included until the commander accepts it.
- `D2f16-019`: the rule that no token enters a VM covers the App's
  installation tokens and its key; a VM receives only GitHub's one-job
  runner configuration.
- `D2f16-020`: the security requirements stay in RFC-0043 after its
  acceptance, and RFC-0004 T28 points to them.
- `D2f16-024`: Softnet's root-owned install is approved and the guest's
  reach to the gateway is an accepted residual risk that the maintainer
  owns; a setup command automates his steps after he authenticates, and
  an HTML step-by-step guide covers what cannot be automated.

## Why the runner account needs a keychain

The keychain is Apple's requirement, not a design choice: Tart's FAQ
reports "an undocumented requirement from Virtualization.Framework (which
Tart uses) to have an unlocked login.keychain available"
([Tart FAQ][tart-faq]), so VMs start only inside a logged-in session. The
runner account's own login keychain serves the VMs, which keeps the
maintainer's keychain, signing credentials and data out of reach. Storing
the App's private key in that keychain is a separate, recommended choice,
following GitHub's advice to keep an App key in a key vault
([GitHub App best practices][gh-app]); a file readable only by the runner
account would also work.

## Work sequence

RFC-0043's "Bring-up and requalification" list is the single ordered
sequence, with an owner and a gate for every step; the delivery steps
below map onto it. Each ends with its evidence, and steps marked
"commander" wait for his word.

1. **Design (this pull request).** Tool records, Proposed RFC-0043, threat
   T28 and this plan, reviewed to `VERDICT: pass` (the verification of
   [#513][513]'s fixes). Done when the pull request is green and the
   commander approves it.
2. **Prerequisites.** [#473][473] is merged (#507); [#486][486] merges,
   and the settings tool applies the new approval setting. Done when
   `npm run repo:settings -- --check` exits 0.
3. **Commander rulings still open**: the items of "Pending the
   commander" above. His acceptance of RFC-0043 comes before the first
   qualification.
4. **Setup command and setup guide, test-first ([#504][504]).** The first
   build deliverables (`REQ-VMR-028`): the `setup` command of the
   controller workspace and the HTML guide
   `docs/engineering/vm-runner-setup.html`, with the guide check, shaped
   with [#483][483] as one tool if the commander adopts the shared
   profiles. They land before the host setup so the maintainer's steps
   run through them. Done when their pull request is green and reviewed.
5. **Gated host setup the maintainer authenticates.** The runner account,
   then Tart's trial with Softnet in that account ([#505][505]), the
   pinned Tart and Softnet installs, the App and its key ([#506][506]),
   each through its setup step or its guide section. A setup step whose
   first run shows it cannot be automated moves to the guide.
6. **Controller, workflow and checks, test-first.** Failing
   requirement-named tests, independent pre-implementation review
   (`REQ-PRC-134`), then the implementation by a different agent, with
   compliance and code review, landing with the routing variable unset.
7. **Image, pin and qualification.** Build the image, pin it, run
   `qualify` with its trials on the maintainer's Mac (`[environment]`),
   and land the evidence pull request.
8. **Switch on.** Start the controller and enable the routing variable.
   Done when `status` exits 0 and the three `F-VMR` features turn
   `passing` together.

## Risks

- Tart's licence is source-available rather than OSI open source, and its
  repository moved from Cirrus Labs to OpenAI; a roadblock sends the work
  to Anka under `D2f16-005`.
- GitHub lists ARM64 self-hosted runners as public preview.
- GitHub advises against self-hosted runners on public repositories; the
  design answers with one-job VMs, `main`-only triggers and host-held
  credentials.
- Softnet runs with root privileges and still lets a guest reach the host
  at the gateway address; the commander accepted that reach
  (`D2f16-024`), and the maintainer closes each host service the
  qualification lists there.
- The setup command's automation is unverified on the Mac until each
  step's first run; the guide is the fallback.

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[473]: https://github.com/nobul-tech/viewsesh/issues/473
[486]: https://github.com/nobul-tech/viewsesh/issues/486
[374]: https://github.com/nobul-tech/viewsesh/issues/374
[483]: https://github.com/nobul-tech/viewsesh/issues/483
[504]: https://github.com/nobul-tech/viewsesh/issues/504
[505]: https://github.com/nobul-tech/viewsesh/issues/505
[506]: https://github.com/nobul-tech/viewsesh/issues/506
[513]: https://github.com/nobul-tech/viewsesh/issues/513
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc43]: ../../rfcs/0043-ephemeral-macos-vm-runners.md
[tart-faq]: https://tart.run/faq/
[gh-app]: https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app
