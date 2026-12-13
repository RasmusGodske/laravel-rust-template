---
description: "The app-wide settings the framework reads, the Laravel way: database, CORS and outside services. A setting only one module reads lives in that module instead, next to the code that uses it."
depends_on: []
---

# Config

One file per section, each registered with the framework's attribute or derive, so there is nothing to call.
Only what the whole app shares belongs here (database, CORS, mail, outside services). The sign-up mode is
authentication's and the mail driver is outbound_mail's, so they sit in those modules.
