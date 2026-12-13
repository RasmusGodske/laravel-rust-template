---
description: "What the running app needs from support: delete one of these and the app breaks. The answer shape of every authorization question, the security headers, outbound mail. Never depends on testing or development, and never on a domain."
level: foundation
depends_on: []
---

# Runtime support

Support is placed by what breaks if you delete it. Runtime support is what the running app breaks without; `support/testing` is what only tests need; `support/development` is what only a developer at work needs. A runtime module never depends on testing or development, and the release build leaves those two out.
