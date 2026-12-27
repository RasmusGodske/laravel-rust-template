use hex::encode;
use laravel::rate_limit::{self, Limit};
use sha2::{Digest, Sha256};

use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodNextAnswer;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInMethodRegistration;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInNextStep, SignInRegistryQueryService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::{
    SignInSettingQueryService, SignInSettings,
};

/// What comes next for an address typed on the first step of the sign-in page. It depends on the address's domain and the configuration only, never on whether
/// an account exists: a known and an unknown address get the same answer, and then fail alike. A project that adds a rule of its own here (an address of a
/// company goes to its provider because an account exists) tells a visitor whether an address has an account; the README says so.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct SignInMethodNextQueryService;

impl SignInMethodNextQueryService {
    /// Tries allowed for one address in a minute, and for one client (the throttle of every guest page, 120 a minute for one client, holds the client's).
    const PER_ADDRESS_PER_MINUTE: u32 = 10;

    /// Asks every method that is on and works, in order, and answers the first opinion. Counts the try against the address (hashed: the cache holds no email).
    pub async fn for_address(email: &str) -> laravel::Result<SignInMethodNextAnswer> {
        let key = format!(
            "sign-in-next:{}",
            encode(Sha256::digest(email.trim().to_lowercase().as_bytes()))
        );
        rate_limit::attempt(&key, Limit::per_minute(Self::PER_ADDRESS_PER_MINUTE)).await??;
        let settings = SignInSettingQueryService::current().await?;
        let asked = Self::those_to_ask(&settings, &SignInRegistryQueryService::all());
        Self::first_opinion(&asked, email).await
    }

    /// The pure core: the first of these methods that has an opinion about the address wins; none says the person goes on to the ways that take an email.
    pub async fn first_opinion(
        methods: &[&'static SignInMethodRegistration],
        email: &str,
    ) -> laravel::Result<SignInMethodNextAnswer> {
        for registration in methods {
            if let Some(next_step) = registration.next_step
                && let Some(SignInNextStep::Redirect(href)) = next_step(email).await?
            {
                return Ok(SignInMethodNextAnswer::GoTo(href));
            }
        }
        Ok(SignInMethodNextAnswer::ChooseAWay)
    }

    /// Whether any way that is on and works answers by address for some address, as things are configured now: only then is the address asked first.
    pub async fn address_decides() -> laravel::Result<bool> {
        let settings = SignInSettingQueryService::current().await?;
        for registration in Self::those_to_ask(&settings, &SignInRegistryQueryService::all()) {
            if let Some(decides) = registration.decides_by_address_now
                && decides().await?
            {
                return Ok(true);
            }
        }
        Ok(false)
    }

    /// The methods that have an opinion about an address and are on and work: a switched-off method owns no address.
    fn those_to_ask(
        settings: &SignInSettings,
        all: &[&'static SignInMethodRegistration],
    ) -> Vec<&'static SignInMethodRegistration> {
        all.iter()
            .copied()
            .filter(|registration| registration.next_step.is_some() && settings.method_shown(registration.key))
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
        SignInRegistrySetting, SignInRegistrySwitch,
    };

    fn setting() -> SignInRegistrySetting {
        SignInRegistrySetting {
            label: "Owns a domain".to_owned(),
            description: String::new(),
            page: None,
            description_when_on: None,
            description_when_off: None,
        }
    }

    static OWNS_A_DOMAIN: SignInMethodRegistration =
        SignInMethodRegistration::new("owns_a_domain", 1, SignInRegistrySwitch::Ticked, setting).with_next_step(
            |_| Box::pin(async { Ok(Some(SignInNextStep::Redirect("/there".to_owned()))) }),
            || Box::pin(async { Ok(true) }),
        );

    fn settings(methods: &[&str], not_working: &[(&str, &str)]) -> SignInSettings {
        SignInSettings {
            methods: methods.iter().map(|method| (*method).to_owned()).collect(),
            methods_on_by_their_own_rule: Vec::new(),
            sign_up_methods: Vec::new(),
            sign_up: "closed".to_owned(),
            not_working: not_working
                .iter()
                .map(|(method, why)| ((*method).to_owned(), (*why).to_owned()))
                .collect(),
        }
    }

    #[test]
    fn a_method_that_owns_an_address_is_asked_only_while_it_is_on_and_works() {
        let all = [&OWNS_A_DOMAIN];
        assert_eq!(
            SignInMethodNextQueryService::those_to_ask(&settings(&["owns_a_domain"], &[]), &all).len(),
            1
        );
        assert!(SignInMethodNextQueryService::those_to_ask(&settings(&[], &[]), &all).is_empty());
        assert!(
            SignInMethodNextQueryService::those_to_ask(
                &settings(&["owns_a_domain"], &[("owns_a_domain", "not set up")]),
                &all
            )
            .is_empty()
        );
    }
}
