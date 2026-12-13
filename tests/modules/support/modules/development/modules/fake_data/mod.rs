use app::modules::support::modules::development::modules::fake_data::FakeDataService;

#[test]
fn the_same_seed_gives_the_same_data_and_another_seed_gives_other_data() {
    let draw = |seed| {
        let mut fake = FakeDataService::new(seed);
        (0..8).map(|_| fake.person_name()).collect::<Vec<_>>()
    };
    assert_eq!(draw(2026), draw(2026));
    assert_ne!(draw(2026), draw(2027));
}

#[test]
fn numbers_stay_inside_their_range_and_the_range_is_used() {
    let mut fake = FakeDataService::new(7);
    let numbers: Vec<i32> = (0..200).map(|_| fake.number_between(1975, 1980)).collect();
    assert!(numbers.iter().all(|number| (1975..=1980).contains(number)));
    for year in 1975..=1980 {
        assert!(numbers.contains(&year), "{year} never came up in 200 draws");
    }
    assert_eq!(fake.number_between(5, 5), 5);
}

#[test]
fn people_have_two_names_and_an_address_at_the_reserved_domain_that_is_never_shared() {
    let mut fake = FakeDataService::new(1);
    let name = fake.person_name();
    assert_eq!(name.split(' ').count(), 2, "{name}");
    let first = FakeDataService::email_address_for("Søren Møller", 1);
    assert_eq!(first, "soren.moller.1@example.com");
    assert_ne!(first, FakeDataService::email_address_for("Søren Møller", 2));
    assert!(first.is_ascii());
}

#[test]
fn a_service_is_named_for_what_it_does() {
    let mut fake = FakeDataService::new(3);
    let name = fake.service_name();
    assert!(
        name.split(' ').count() == 2 && name.chars().next().is_some_and(char::is_uppercase),
        "{name}"
    );
}
