---
description: "Believable, generic, repeatable fake data for the dev seed: the same seed always gives the same names, emails and numbers. It knows no domain."
level: tooling
depends_on: []
---

# Fake data

What the dev seed ([database/seeders](../../../../../../../database/seeders/mod.rs)) draws on to fill a fresh database with data
that looks like a small real organisation: people with first and last names, email addresses at the reserved `example.com`
domain, service names, and numbers in a range. It never touches the clock, the system's randomness or the network, so two
seeds of the same number produce the same data and a screenshot taken today matches one taken tomorrow.

It knows no domain: the seed owns what a car or a user is and asks this module only for generic pieces.
It is built only with the `dev-tools` feature, so the release build does not contain it.
