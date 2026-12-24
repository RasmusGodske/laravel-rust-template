---
status: checked
check: key-rotation-test
version: 1.0.1
---

`protected-data:reencrypt` (daily on the schedule) re-encrypts every registered column a batch at a time and records its position; the test stops it midway and resumes it.
