---
description: The instructions an agent follows to add the activity export to a project made from the template.
---

# Steps: activity export

Read [README.md](README.md) first. Work in the project's own layout: if it moved a folder this recipe names, use the new place.
`reference/` holds the new files whole, at the paths they have in the template; `tests/` holds the test.

1. **Check it fits.** The project has `src/modules/identity/modules/user/` with `UserQueryOnBehalfService::activity_done_by` and a route
   `/adm/actors/{id}/activity`. If either is gone, stop and say so: the recipe builds on them.
2. **Copy the three new files** from `reference/src/modules/identity/modules/user/` to the same place in the project:
   `data/activity_csv.rs`, `data_views/user_activity_export_data_view.rs`, `handlers/web/activity_export.rs`.
3. **Register them**, keeping each file's alphabetical place:
   - `data/mod.rs`: `mod activity_csv;` and `pub(in crate::modules::identity::modules::user) use activity_csv::ActivityCsv;`
   - `data_views/mod.rs`: `mod user_activity_export_data_view;` and `pub use user_activity_export_data_view::UserActivityExportDataView;`
   - `handlers/web/mod.rs`: `mod activity_export;` and `pub use activity_export::activity_export;`
   - `public/mod.rs`: add `UserActivityExportDataView` to the `data_views` re-export.
4. **Mount the route** in `src/routes/web/adm/users.rs`, after the activity page:
   `route.get("/actors/{id}/activity-export", users::activity_export);`
5. **Copy the test** from this recipe's `tests/modules/identity/modules/user/activity_export.rs` to the same place under the project's `tests/` and add
   `mod activity_export;` to that folder's `mod.rs`.
6. **Run** `cargo fmt`, `npm run types:generate` (the new route has generated route helpers, which are committed), then `cargo test --test modules activity_export`, then `npm run qa`. Every existing check and the new test must pass.
7. **Record it** in `template-origin.json`: under `recipes`, `"activity-export": "1.0.0"`.

Optional, and a person's choice: a link to the CSV on the activity page (`resources/js/.../Activity.vue`). The recipe leaves the page alone.
