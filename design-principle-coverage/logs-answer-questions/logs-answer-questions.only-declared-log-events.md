---
status: checked
check: log-events
version: 1.0.0
---

The macro takes the name as a literal and the generated list holds every name the code uses, so a line can only be a listed event; the check fails a name that is not `<module>.<what_happened>` or is used twice. The name is declared where the line is written, not in a separate declaration: the principle's second half (a line can use only an event its module declared) is met by the list being generated from the lines themselves.
