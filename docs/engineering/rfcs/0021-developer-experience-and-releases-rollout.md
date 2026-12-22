# RFC-0021 Rollout: Developer experience, development builds and releases

- Supplement to:
  [RFC-0021](../../../rfcs/0021-developer-experience-and-releases.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0021)

## REF-0021-01

**Companion changes.**

The v0.0 amendment (#173) connects this design to RFC-0001's renderer
directory, [RFC-0004][rfc0004] threats T13 and T21, [RFC-0008][rfc0008]
(REQ-BLD-140, 141) and [RFC-0010][rfc0010] (REQ-UPD-020).
The [RFC template][template], build and RFC area rules and
[Vite record][vite] carry the authoring and development decisions. The
[research index][index] points authors to this standard.

When #174 ships in v0.0, add the docs check to `AGENTS.md` "Commands".
When #175 ships in v0.1, add the development command there and link its
requirements from [CONTRIBUTING.md][contrib].

[index]: ../../research/README.md
[rfc0004]: ../../../rfcs/0004-threat-model.md
[rfc0008]: ../../../rfcs/0008-repository-build-release.md#versions-and-changelog
[rfc0010]: ../../../rfcs/0010-updates.md#feed
[template]: ../../../rfcs/TEMPLATE.md#sources
[vite]: ../tool-evaluations/vite.md
[contrib]: ../../../CONTRIBUTING.md
