---
description: The activity log. It defines only the shape of an entry and the trait a module's events implement; each module declares its own events. Append-only, ids only, written in the same transaction as the change.
level: foundation
depends_on:
  - module: identity/actor
    reason: An entry records the principal and the performer of the actor that changed something.
  - crate: inventory
    reason: Modules register who may see their subjects' entries, discovered at start.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/translation
    reason: The reason shown when a person may not see what an activity entry is about is translated.
---

# Activity

Every change worth tracing is written as an entry by the module's **creating, updating or deleting service, in the same
transaction as the change**: roll the change back and the entry goes with it.

- **Events live in their module.** A module declares its events in its own `events/`, each
  implementing `ActivityEvent`: a stable key (`car.created`), a typed payload and a description. This
  module never opens a payload and knows no other module's events (it imports no other module).
- **An entry holds** principal, performer, event key, subject, related subjects, payload and time.
  "A created X on behalf of B" reads straight from principal and performer. A token's actions show the
  token as performer and its user as principal; a system job's entries name the job.
- **Entities by key and id.** A subject is a type key its module declares plus an id. Payloads hold ids
  and field names, never names or emails.
- **Append-only.** An entry is never changed or deleted. Erasing a user only blanks the user it points at.
- **Two views.** Everything about an entity (as subject or related subject), and everything an actor
  did (as principal or performer).
- **Reading.** An entry is shown only when the reader may see its subject, as the subject module's own
  authorization says: a module registers that with a `SubjectVisibility` in its `events/`.
- **Services.** `ActivityCreationService` (also exported as `ActivityCreationService`) writes an entry; `ActivityQueryOnBehalfService`
  (also exported as `ActivityQueryOnBehalfService`) reads the entries an actor may see, asking `services/activity_authorization_service`.
