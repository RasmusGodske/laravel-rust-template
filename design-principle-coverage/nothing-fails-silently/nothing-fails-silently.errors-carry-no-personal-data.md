---
status: checked
check: error-tracking-tests
version: 1.1.1
---

A report is built field by field from the status, the place, a scrubbed message, the version, the environment and the actor id; a test raises an error whose message and context hold an email, a token and a cookie and asserts none is in what is sent. Messages are scrubbed by shape (an `@`, a long token, a long number): a name typed into a message is not caught, so error messages must not interpolate people's data (review).
