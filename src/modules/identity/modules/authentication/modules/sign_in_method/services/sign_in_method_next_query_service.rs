use hex::encode;
use laravel::rate_limit::{self, Limit};
use sha2::{Digest, Sha256};

use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodNextAnswer;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInMethodRegistration;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInNextStep, SignInRegistryQueryService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;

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
        let mut asked: Vec<&'static SignInMethodRegistration> = Vec::new();
        for registration in SignInRegistryQueryService::all() {
            if registration.next_step.is_some() && settings.method_shown(registration.key) {
                asked.push(registration);
            }
        }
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
        for registration in SignInRegistryQueryService::all() {
            if let Some(decides) = registration.decides_by_address_now
                && settings.method_shown(registration.key)
                && decides().await?
            {
                return Ok(true);
            }
        }
        Ok(false)
    }
}
