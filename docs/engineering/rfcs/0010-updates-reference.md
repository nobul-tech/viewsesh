# RFC-0010 Reference: Updates

- Supplement to: [RFC-0010](../../../rfcs/0010-updates.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0010)

Source citations `(S<n>)` resolve in
[RFC-0010 Sources](../../../rfcs/0010-updates.md#sources).

## REF-0010-01

Signing needs, accounts and prices published on 2026-12-09 (S10, S15 to S17).

| OS | What background updates need | Cost | Account | Without it |
| ---- | ------------------------------ | ------ | --------- | ------------ |
| macOS | Developer ID signature and notarization | 99 USD per membership year | Apple Developer Program: the commander is enrolled (D7141-090) | for builds before the first signed one: notify route only; users open each new version by hand with "Open Anyway" |
| Windows | nothing for Squirrel itself; a signature for SmartScreen and Smart App Control reputation | SignPath Foundation: free for open-source projects; Azure Artifact Signing: 9.99 USD a month (Basic); OV certificate about 150 to 300 USD a year | SignPath: application after the first release, certificate issued to SignPath Foundation, manual approval per release; Artifact Signing: Azure subscription, identity validation in 1 to 30 business days, individuals in the US or Canada only | each unsigned version starts with no SmartScreen reputation, and Smart App Control can block it |
| Linux | the signed apt repository (v0.2, D7141-090) | free on GitHub within its limits (S18); a GPG key (D7141-100) | none beyond GitHub | notify route only |

Windows signing is decided after v0.1 (D7141-062); until then Windows
builds stay unsigned (D7141-012) and update automatically only if the
Smart App Control spike passes (D7141-090). SignPath requires software
that sends user data to systems the user did not specify to show a
privacy policy and an option to turn it off during installation (S16);
whether the update check counts, and how a wizard-free Squirrel install
meets it, is unknown and goes into that application.

EV certificates no longer bypass SmartScreen (S9). Electron's code-signing
tutorial still says Windows requires EV and that Artifact Signing removes
SmartScreen warnings; Microsoft's newer pages say otherwise, and this RFC
follows Microsoft (S9, S15, S19).

## REF-0010-02

Closed `v1.2` and `v1.3` unresolved-question notes (`D7141-090`, `D7141-100`).

The commander's turn-48 answers closed v1.2's questions on Apple
enrolment, the manifest keys, Windows signing in v0.1 and the Linux
channel (D7141-090); Design, "Install routes", "Signing keys", "Signing
needs and costs" and "Linux in v0.2" hold the answers. His turn-51
answer closed v1.3's question, which key signs the v0.2 apt repository
("Signing needs and costs": a GPG key, which the Ed25519 manifest key is
not): its own GPG key, kept on the commander's machine like the manifest
key, which agents never create, read or hold (D7141-100, RFI 7141-52-3:
"52-3) yes"; D7141-064). v0.2's change to this RFC specifies the
repository with that key.
