---
description: Sending email behind a small interface with a real and a fake implementation. In development and tests the fake is the default, and what it "sent" lands on the local inbox page.
level: foundation
depends_on: []
---

# Outbound mail

Every outside service sits behind a small interface with a real and a fake implementation, and
the fake is the default where it should be (local and tests, with no variable to set). For mail:

- `MAIL_DRIVER=fake` (the default outside production) keeps each message in `dev_inbox`, shown on
  the local inbox page at `/dev/inbox` (handler `handlers/web/inbox`, mounted by `src/routes/web/dev.rs`) and readable in tests with `OutboundMailService::sent_to` (also exported as `OutboundMailService`).
- `MAIL_DRIVER=real` sends through the framework's mailer, configured by its own `MAIL_*` variables.
- `forget` removes what the fake kept for an address, so erasing a user leaves no email behind.
