---
status: not-yet
version: 2.0.0
---

Users, service accounts, API tokens and MCP apps are rows made by their creation services, never on first use. A scheduled job's actor is a name carried by the job's context, not a row, so its history is not a plain reference by id. Closing it means a stored actor for each scheduled job; the lens asks the question for anything new (point 9).
