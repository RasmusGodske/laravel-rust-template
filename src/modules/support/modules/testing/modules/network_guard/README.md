---
description: "Workaround for a framework gap: a service provider that installs the framework's HTTP fake when the application boots, so a test never makes a real call. It can go when the framework offers this itself (docs/framework-gaps.md)."
level: foundation
depends_on: []
---

# Network guard

The framework's HTTP fake can only be installed inside a running application and lives as long as its handle, so
a provider installs it at boot and keeps it for the application's life. A test that fakes the host it calls still can.
