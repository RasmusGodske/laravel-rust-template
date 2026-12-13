---
status: not-yet
version: 1.0.2
---

Code reads time only through laravel::now() (the deterministic-tests check); the framework's test application owns the clock and tests move it with app.travel. That every test starts from one fixed moment is the framework's behaviour and is not checked here.
