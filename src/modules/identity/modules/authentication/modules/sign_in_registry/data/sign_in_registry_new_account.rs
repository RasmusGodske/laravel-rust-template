use std::collections::BTreeMap;

use laravel::str::Uuid;

/// What a method is told when an account is made: whose, and what the form that made it brought for methods, each under the key of the method it is for.
/// A method takes the fields it knows and ignores the rest. It never prints, so a password is never in a log.
pub struct SignInRegistryNewAccount {
    pub user_id: Uuid,
    pub fields: BTreeMap<String, String>,
}
