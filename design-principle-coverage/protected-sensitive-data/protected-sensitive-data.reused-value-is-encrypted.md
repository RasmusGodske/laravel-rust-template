---
status: review
lens: security
version: 1.0.0
---

The only value the app reads back is the authenticator secret, stored encrypted (`Encrypted<String>`) and registered for rotation. A reviewer asks it of any new column that holds a key for something else.
