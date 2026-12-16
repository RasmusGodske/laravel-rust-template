---
status: review
lens: security
version: 1.0.0
---

The retention job (`auth:retention`, daily) blanks addresses and deletes records past their period, and a test moves the clock to see it. The activity log is kept as the audit trail and holds ids only: whether that is allowed to stay is a decision for a person, so a reviewer asks it of any new place.
