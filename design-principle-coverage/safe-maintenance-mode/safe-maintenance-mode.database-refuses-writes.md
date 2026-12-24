---
status: not-yet
version: 1.0.0
---

Not built. PostgreSQL can refuse writes for the application's role or database (`default_transaction_read_only`, or a read-only role), which is what the principle asks of the database as the lock; nothing sets or tests it here. The deployment's own repository would run it, with the switch.
