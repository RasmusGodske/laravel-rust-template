---
status: not-yet
version: 1.0.0
---

Not built, and the part that exists is the other half: a write that fails reaches the error tracker (`error_tracking`, nothing-fails-silently), so a write the database refuses would show as an error once the switch exists. No test makes the database refuse a write and looks for the report.
