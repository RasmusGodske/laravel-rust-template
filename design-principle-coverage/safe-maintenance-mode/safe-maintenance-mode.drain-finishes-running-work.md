---
status: not-yet
version: 1.0.0
---

Not built. With the switch on, the server would refuse new writes while requests that are already running finish, and the queue worker would take no new job while its current job finishes. Nothing here knows which work is running: the job monitor (`job_monitor`) records scheduled jobs' check-ins, not what runs now.
