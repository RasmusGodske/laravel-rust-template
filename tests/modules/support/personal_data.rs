//! The column test of the personal data register (`personal-data-register.json`): every column of the real schema, after every
//! migration ran on an empty database, is sorted there twice (personal or not, sensitive or not), and everything the register
//! names as a column exists. Run on a new column, it fails and says which one and what to write.

use std::collections::BTreeSet;

use laravel::testing::prelude::*;
use serde_json::Value;

fn register() -> Value {
    let path = format!("{}/personal-data-register.json", env!("CARGO_MANIFEST_DIR"));
    serde_json::from_str(&std::fs::read_to_string(path).expect("personal-data-register.json is missing")).unwrap()
}

async fn schema_columns() -> laravel::Result<BTreeSet<String>> {
    let db = laravel::db::default_connection()?;
    let mut all = BTreeSet::new();
    for table in db.schema().tables().await? {
        for column in db.schema().columns(&table.name).await? {
            assert!(
                column.comment.is_none(),
                "{}.{} has a comment: the sorting lives in personal-data-register.json, not in column comments",
                table.name,
                column.name
            );
            all.insert(format!("{}.{}", table.name, column.name));
        }
    }
    Ok(all)
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_column_is_sorted_in_the_register_and_the_register_names_only_real_columns(
    _app: Application,
) -> laravel::Result<()> {
    let register = register();
    let sorted: BTreeSet<String> = register["columns"].as_object().unwrap().keys().cloned().collect();
    let real = schema_columns().await?;

    let unsorted: Vec<_> = real.difference(&sorted).collect();
    assert!(
        unsorted.is_empty(),
        "these columns are not sorted in personal-data-register.json (`columns`): {unsorted:?}. For each say `personal` (personal, \
         may_contain or not_personal), whether it is `sensitive` (hashed, encrypted, or why neither) and its `place`; see docs/personal-data.md"
    );
    let stale: Vec<_> = sorted.difference(&real).collect();
    assert!(
        stale.is_empty(),
        "personal-data-register.json names columns that do not exist (remove or rename them): {stale:?}"
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn every_entry_says_what_it_must(_app: Application) -> laravel::Result<()> {
    let register = register();
    let places = register["places"].as_object().unwrap();
    for (key, place) in places {
        for field in ["section", "what", "purpose", "retention", "end"] {
            assert!(
                place[field].as_str().is_some_and(|text| !text.trim().is_empty()),
                "place `{key}` has no `{field}`"
            );
        }
    }
    for (name, column) in register["columns"].as_object().unwrap() {
        let personal = column["personal"].as_str().unwrap_or_default();
        assert!(
            ["personal", "may_contain", "not_personal"].contains(&personal),
            "column `{name}`: `personal` must be personal, may_contain or not_personal"
        );
        let place = column["place"].as_str().unwrap_or_default();
        let entry = places
            .get(place)
            .unwrap_or_else(|| panic!("column `{name}` names place `{place}`, which is not in `places`"));
        assert_eq!(
            entry["section"], "database",
            "column `{name}` must name a database place"
        );
        if personal == "may_contain" {
            assert!(
                column["use"].as_str().is_some_and(|text| !text.trim().is_empty()),
                "column `{name}` may contain personal data: say how it is likely used (`use`)"
            );
        }
        if column["sensitive"].as_bool().unwrap_or_default() {
            let protection = column["protection"].as_str().unwrap_or_default();
            assert!(
                ["hashed", "encrypted", "neither"].contains(&protection),
                "sensitive column `{name}` must say hashed, encrypted or neither"
            );
            if protection == "neither" {
                assert!(
                    column["why"].as_str().is_some_and(|text| !text.trim().is_empty()),
                    "sensitive column `{name}` is neither hashed nor encrypted: say why (`why`)"
                );
            }
        }
        if column["sensitive"].is_null() {
            panic!("column `{name}` does not say whether it is sensitive");
        }
    }
    Ok(())
}
