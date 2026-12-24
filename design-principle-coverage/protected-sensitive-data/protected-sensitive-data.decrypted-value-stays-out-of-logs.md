---
status: review
lens: security
version: 1.0.1
---

The framework's `Encrypted<T>` redacts its Debug output and cannot be serialised, and the `no-personal-data-in-logs` check refuses secret-like log fields. A reviewer asks that a decrypted value is not passed to a log, a cache or an error.
