use crate::modules::identity::modules::authentication::modules::sign_in_registry::data::SignInMethodRegistration;

/// The registered methods, in the order they ask to stand in.
pub struct SignInRegistryQueryService;

impl SignInRegistryQueryService {
    #[must_use]
    pub fn all() -> Vec<&'static SignInMethodRegistration> {
        let mut registrations: Vec<&'static SignInMethodRegistration> =
            inventory::iter::<SignInMethodRegistration>.into_iter().collect();
        registrations.sort_by_key(|registration| (registration.order, registration.key));
        registrations
    }
}
