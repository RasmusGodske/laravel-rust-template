const FIRST_NAMES: [&str; 24] = [
    "Maja", "Oliver", "Freja", "Noah", "Ida", "William", "Clara", "Lucas", "Emma", "Frederik", "Ella", "Magnus",
    "Sofie", "Viktor", "Alma", "Emil", "Agnes", "Anton", "Nora", "Elias", "Astrid", "Oscar", "Liv", "Malthe",
];
const LAST_NAMES: [&str; 20] = [
    "Nielsen",
    "Jensen",
    "Hansen",
    "Pedersen",
    "Andersen",
    "Christensen",
    "Larsen",
    "Sørensen",
    "Rasmussen",
    "Jørgensen",
    "Petersen",
    "Madsen",
    "Kristensen",
    "Olsen",
    "Thomsen",
    "Poulsen",
    "Johansen",
    "Møller",
    "Mortensen",
    "Knudsen",
];
const SERVICE_PREFIXES: [&str; 8] = [
    "Nightly",
    "Weekly",
    "Inventory",
    "Billing",
    "Reporting",
    "Backup",
    "Calendar",
    "Partner",
];
const SERVICE_KINDS: [&str; 6] = ["importer", "exporter", "sync", "bot", "webhook", "agent"];

/// A small repeatable generator: the same seed always gives the same sequence, on every machine and every day.
pub struct FakeDataService {
    state: u64,
}

impl FakeDataService {
    pub fn new(seed: u64) -> Self {
        Self { state: seed }
    }

    /// The next number of the sequence (SplitMix64).
    fn next_number(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut mixed = self.state;
        mixed = (mixed ^ (mixed >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        mixed = (mixed ^ (mixed >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        mixed ^ (mixed >> 31)
    }

    /// One of the given choices.
    pub fn pick<'a, T>(&mut self, choices: &'a [T]) -> &'a T {
        let index = (self.next_number() % choices.len() as u64) as usize;
        &choices[index]
    }

    /// A whole number from `lowest` to `highest`, both included.
    pub fn number_between(&mut self, lowest: i32, highest: i32) -> i32 {
        let span = (i64::from(highest) - i64::from(lowest) + 1).max(1) as u64;
        lowest + (self.next_number() % span) as i32
    }

    /// A first and a last name, such as "Freja Nielsen".
    pub fn person_name(&mut self) -> String {
        format!("{} {}", self.pick(&FIRST_NAMES), self.pick(&LAST_NAMES))
    }

    /// The name of an integration, such as "Nightly importer".
    pub fn service_name(&mut self) -> String {
        format!("{} {}", self.pick(&SERVICE_PREFIXES), self.pick(&SERVICE_KINDS))
    }

    /// An address at the reserved `example.com` domain, made from a person's name and `number`, so two people with the
    /// same name still have different addresses.
    pub fn email_address_for(person_name: &str, number: usize) -> String {
        let local: String = person_name
            .to_lowercase()
            .chars()
            .map(|letter| match letter {
                'ø' => 'o',
                'æ' => 'a',
                'å' => 'a',
                ' ' => '.',
                other => other,
            })
            .collect();
        format!("{local}.{number}@example.com")
    }
}
