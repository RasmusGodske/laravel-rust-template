---
status: not-yet
version: 1.0.0
---

Not built. The framework (laravel-rust 0.3.0) has no maintenance switch of its own (no `down`, no maintenance state in the crate), and the three places that write here have nothing in common to stop them at once: requests that change data (the server), background jobs (the queue worker, a process of its own) and scheduled tasks (the scheduler, another). What is missing is one stored switch that all three read, and a middleware, a worker check and a scheduler check that obey it.
