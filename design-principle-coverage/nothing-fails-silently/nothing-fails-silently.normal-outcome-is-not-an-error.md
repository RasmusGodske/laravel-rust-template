---
status: checked
check: error-tracking-tests
version: 1.0.0
---

A test sends a missing page, a link nobody issued, a wrong password, invalid input and a guest's request for a signed-in page, and asserts each response was rendered without a failure being reported (`assert_nothing_reported`). New expected outcomes are held to it by review: return a 4xx, do not raise a 5xx.
