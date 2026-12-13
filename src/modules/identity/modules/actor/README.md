---
description: The Actor every action receives. A principal (whose access applies) and a performer (who did it), defined once with no dependencies.
level: foundation
depends_on: []
---

# Actor

Every action below a handler receives an `Actor`, never a user. The actor carries a principal and
a performer from day one, even while they are the same: a person acting for themselves has the
same user as both, an API token has the token as performer and the user who made it as principal.

This module only defines the type. The one place that builds it for a request is the
[authentication](../authentication/README.md) module's extractor.
