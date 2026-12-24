---
status: checked
check: log-events
version: 1.0.0
---

The macro takes fields as `tracing` does, and the check fails a message that interpolates (`{}`): a detail glued into the sentence. A detail put in a field is the author's choice; a message with no braces that still holds a value (a plain concatenation) is not caught.
