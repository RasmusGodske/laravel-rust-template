//! Dev data that fills a fresh database with a small believable organisation, so every page has something to show:
//! an admin, a normal user, a dozen more people (one of them an admin, one disabled), a few service accounts, about
//! twenty cars, and the activity their creation and changes leave behind.
//!
//! The seed goes through the modules' services only, so it obeys the same rules as the app. It draws its names and
//! numbers from the repeatable fake-data module of `support/development`, with a fixed seed, so a fresh database always
//! gets the same data. It is built only with the `dev-tools` feature, so a release binary has no seed and no dev login.

use laravel::db::seeder;

use crate::modules::car::{CarCreationOnBehalfService, CarInput, CarUpdateOnBehalfService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInUpdateService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::{
    RegistrationCreationOnBehalfService, RegistrationCreationService, RegistrationOutcome,
};
use crate::modules::identity::modules::service_account::{ServiceAccountCreationOnBehalfService, ServiceAccountInput};
use crate::modules::identity::modules::user::{
    UserDeletionOnBehalfService, UserIdentityService, UserNewInput, UserUpdateOnBehalfService,
};
use crate::modules::support::modules::development::modules::fake_data::FakeDataService;

/// The dev login. It exists only in the seed: nothing in production creates it.
const ADMIN_EMAIL: &str = "admin@example.com";
const USER_EMAIL: &str = "user@example.com";
/// A person on the domain the development provider owns on a machine that sets `OIDC_FAKE_EMAIL_DOMAINS=company.example`: typing her address on the sign-in page
/// takes the whole way through (the provider, then back in as her).
const COMPANY_USER_EMAIL: &str = "anna@company.example";
const DEV_PASSWORD: &str = "dev-password-1234";
/// The seed of the fake data: change it and every name changes, keep it and a fresh database is always the same.
const FAKE_DATA_SEED: u64 = 2026;
const PEOPLE: usize = 12;
const SERVICE_ACCOUNTS: usize = 3;
const CARS: usize = 20;
const MODELS: [(&str, [&str; 3]); 6] = [
    ("Volvo", ["V70", "XC60", "240"]),
    ("Volkswagen", ["Golf", "Beetle", "Transporter"]),
    ("Mazda", ["MX-5", "CX-5", "323"]),
    ("Toyota", ["Corolla", "Yaris", "Land Cruiser"]),
    ("Ford", ["Fiesta", "Focus", "Mustang"]),
    ("Peugeot", ["205", "308", "Partner"]),
];

fn input<T: serde::de::DeserializeOwned>(value: serde_json::Value) -> laravel::Result<T> {
    Ok(serde_json::from_value(value)?)
}

fn refused(what: &str) -> laravel::Error {
    laravel::Error::msg(format!("the seed could not {what}"))
}

/// Makes the person on the company domain, once: with a password like the others, so she can also sign in the plain way.
async fn make_the_company_user(admin: &Actor) -> laravel::Result<()> {
    if UserIdentityService::find_by_email(COMPANY_USER_EMAIL).await?.is_some() {
        return Ok(());
    }
    let person: UserNewInput = input(serde_json::json!({ "name": "Anna Company", "email": COMPANY_USER_EMAIL }))?;
    let RegistrationOutcome::Created(id) = RegistrationCreationOnBehalfService::new(admin).invite(person).await? else {
        return Err(refused("create the person on the company domain"));
    };
    PasswordSignInUpdateService::set(id, DEV_PASSWORD).await?;
    Ok(())
}

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    if let Some(admin) = UserIdentityService::find_by_email(ADMIN_EMAIL).await? {
        // A database seeded before she was part of the seed gets her now, and nothing else changes.
        make_the_company_user(&Actor::user(admin.id)).await?;
        println!("Dev login: {ADMIN_EMAIL} / {DEV_PASSWORD} (admin), {USER_EMAIL} / {DEV_PASSWORD} (normal user)");
        return Ok(());
    }

    let RegistrationOutcome::Created(admin_id) =
        RegistrationCreationService::create_first_admin("Dev Admin", ADMIN_EMAIL, Some(DEV_PASSWORD)).await?
    else {
        return Err(refused("create the admin"));
    };
    let admin = Actor::user(admin_id);

    let mut fake = FakeDataService::new(FAKE_DATA_SEED);

    let user: UserNewInput = input(serde_json::json!({ "name": "Dev User", "email": USER_EMAIL }))?;
    let RegistrationOutcome::Created(user_id) = RegistrationCreationOnBehalfService::new(&admin).invite(user).await?
    else {
        return Err(refused("create the user"));
    };
    PasswordSignInUpdateService::set(user_id, DEV_PASSWORD).await?;
    make_the_company_user(&admin).await?;

    let mut people = vec![user_id];
    for number in 1..=PEOPLE {
        let name = fake.person_name();
        let email = FakeDataService::email_address_for(&name, number);
        let person: UserNewInput = input(serde_json::json!({ "name": name, "email": email }))?;
        let RegistrationOutcome::Created(id) = RegistrationCreationOnBehalfService::new(&admin).invite(person).await?
        else {
            return Err(refused("create a person"));
        };
        PasswordSignInUpdateService::set(id, DEV_PASSWORD).await?;
        people.push(id);
    }
    // One of them an administrator, one disabled: the users page and the activity page show both.
    UserUpdateOnBehalfService::new(&admin)
        .set_admin(people[2], true)
        .await
        .map_err(|_| refused("make a person an administrator"))?;
    UserDeletionOnBehalfService::new(&admin)
        .disable(people[PEOPLE])
        .await
        .map_err(|_| refused("disable a person"))?;

    let accounts = ServiceAccountCreationOnBehalfService::new(&admin);
    accounts
        .create(input::<ServiceAccountInput>(
            serde_json::json!({ "name": "Dev importer" }),
        )?)
        .await
        .map_err(|_| refused("create the service account"))?;
    for _ in 1..SERVICE_ACCOUNTS {
        accounts
            .create(input::<ServiceAccountInput>(
                serde_json::json!({ "name": fake.service_name() }),
            )?)
            .await
            .map_err(|_| refused("create a service account"))?;
    }

    let cars = CarCreationOnBehalfService::new(&admin);
    let mut created: Vec<(String, String, String)> = Vec::new();
    for (name, make, year) in [
        ("Estate", "Volvo", 1998),
        ("Beetle", "Volkswagen", 1969),
        ("Roadster", "Mazda", 1990),
    ] {
        let row = cars
            .create(input::<CarInput>(
                serde_json::json!({ "name": name, "make": make, "model_year": year }),
            )?)
            .await
            .map_err(|_| refused("create a car"))?;
        created.push((row.id, row.name, row.make));
    }
    for _ in created.len()..CARS {
        let (make, models) = fake.pick(&MODELS);
        let model = fake.pick(models);
        let year = fake.number_between(1975, 2024);
        let row = cars
            .create(input::<CarInput>(
                serde_json::json!({ "name": format!("{make} {model}"), "make": make, "model_year": year }),
            )?)
            .await
            .map_err(|_| refused("create a car"))?;
        created.push((row.id, row.name, row.make));
    }
    // A few changes, so a car's history has more than its creation.
    let changes = CarUpdateOnBehalfService::new(&admin);
    for (id, name, make) in created.iter().take(4) {
        let year = fake.number_between(1975, 2024);
        changes
            .update(
                id.parse().map_err(|_| refused("read a car's id"))?,
                input::<CarInput>(serde_json::json!({ "name": name, "make": make, "model_year": year }))?,
            )
            .await
            .map_err(|_| refused("change a car"))?;
    }

    println!("Dev login: {ADMIN_EMAIL} / {DEV_PASSWORD} (admin), {USER_EMAIL} / {DEV_PASSWORD} (normal user)");
    Ok(())
}
