---
description: "Background jobs that carry a job context: who started them, when someone did. Queue with the one dispatch, schedule with the one schedule function; neither accepts a job without a context. The machinery knows no identity."
level: foundation
depends_on: []
---

# Jobs

Every job carries a `JobContext`, beside its own data, and the only way to queue or schedule one accepts nothing else.

- The context holds an **optional actor**, present exactly when someone triggered the job: it then acts through on-behalf
  services, as a handler does. It is absent when the schedule or the system runs the job: it then calls base services, and the
  logs say "started by the schedule". There is no system actor: nobody is invented to stand in for nobody.
- A job that can be both (a sync that a person can start and the schedule runs) is one job whose context says which.
- The context is an object so that a later multi-tenant variant adds a tenant scope to it without touching a job. Its actor type
  is a parameter: the machinery does not know what an actor is, so it depends on no domain. A project's jobs say `JobContext<Actor>`.
- Queue with `jobs::dispatch(job)` and schedule with `schedule.scheduled_job(job)`; both take a `ContextJob` and nothing else.
  A check fails on the framework's own `.dispatch()` and `schedule.job(..)` anywhere else, and a scheduled job with an actor
  fails when the schedule is built.
- Concrete jobs live in the `jobs/` folder of the module whose work they do. A job **is safe to run twice**: queues retry. Each
  job has a test that runs it twice and compares.
- Everything that runs on a timer is listed in one file, `src/schedule.rs`, like the root routes file.
