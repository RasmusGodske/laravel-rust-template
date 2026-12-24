---
status: checked
check: version-from-pipeline
version: 1.0.1
---

The release workflow tags the commit with the version (an annotated tag of the same name) and reports the commit in the binary (`APP_COMMIT`); `version-from-pipeline` fails when the workflow stops tagging.
