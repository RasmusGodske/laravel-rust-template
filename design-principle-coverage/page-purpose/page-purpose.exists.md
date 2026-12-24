---
status: checked
check: page-purpose
version: 1.0.2
---

Every page file (`*PurePage.vue` under domain-components) must open with a purpose comment; the `page-purpose` check fails the build on one without, and a fixture proves it. A page that opens a modal also names it (`Modal:`), which the check asks for as well.
