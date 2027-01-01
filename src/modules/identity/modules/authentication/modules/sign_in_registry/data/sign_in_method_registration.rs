use std::future::Future;
use std::pin::Pin;

use laravel::str::Uuid;

use super::{
    SignInNextStep, SignInRegistryAccountLink, SignInRegistryGroup, SignInRegistryNewAccount, SignInRegistrySetting,
    SignInRegistrySwitch, SignInWorking,
};

/// What a method answers when asked, which may ask the database.
pub type SignInRegistryFuture<T> = Pin<Box<dyn Future<Output = laravel::Result<T>> + Send>>;

/// What a method answers when asked what a person can connect to their account through it.
pub type SignInRegistryAccountLinks = fn(Uuid) -> SignInRegistryFuture<Vec<SignInRegistryAccountLink>>;

/// What a method answers when asked what comes next for an address.
pub type SignInRegistryNextStep = fn(&str) -> SignInRegistryFuture<Option<SignInNextStep>>;

/// A sign-in method, registered once with `inventory::submit!` from its own module. Consumers ask every registration and name no method, so deleting the
/// method's module leaves them as they were.
pub struct SignInMethodRegistration {
    /// The method's name as the settings and the sessions know it (what `AUTH_METHODS` lists).
    pub key: &'static str,
    /// Where the method stands among the others: lower first.
    pub order: u32,
    pub switch: SignInRegistrySwitch,
    /// How the settings overview shows it.
    pub setting: fn() -> SignInRegistrySetting,
    /// Whether an account made by signing up can sign in with this method (one whose proof the new account already has), so signing up is open only while one of them is on.
    pub signs_up: bool,
    /// Whether the secret a sign-up form carries (a password) is this method's: a new account is given it, and a sign-up has proved itself by this method.
    pub takes_sign_up_secret: bool,
    /// Whether the method is on when nobody has said which are (no `AUTH_METHODS`, nothing saved). Only a ticked method has a default.
    pub on_from_the_start: bool,
    /// Where the method's part of the sign-in page stands.
    pub group: SignInRegistryGroup,
    /// Whether the method works now, and if not why. None: it always does. A method that is on but does not work is not shown, and the settings say why.
    pub works_now: Option<fn() -> SignInRegistryFuture<SignInWorking>>,
    /// What the method's part of the sign-in page needs, asked only while the method is on and works; none when it has no part to show.
    pub page_data: Option<fn() -> SignInRegistryFuture<Option<serde_json::Value>>>,
    /// What the method's part of the sign-up page needs (a password field, say), asked only while the method is on and works and signing up is open; none when it
    /// has no part there.
    pub sign_up_page_data: Option<fn() -> SignInRegistryFuture<Option<serde_json::Value>>>,
    /// Whether the method has a part on the phone's sign-in page (its `page_data` is what that part gets).
    pub on_phone: bool,
    /// What the method says should happen next for an address typed on the page, when it has an opinion. It answers from the address's domain and the
    /// configuration only, never from whether an account exists.
    pub next_step: Option<SignInRegistryNextStep>,
    /// Whether, as things are configured now, the method answers by address for some address at all (a provider owns an email domain): only then is the address
    /// asked first. A method with a `next_step` and nothing to decide leaves the page as it was.
    pub decides_by_address_now: Option<fn() -> SignInRegistryFuture<bool>>,
    /// Whether the way can fill the email field by itself (a passkey offered beside the address).
    pub fills_email_field: bool,
    /// Where the sign-in page sends the person at once, when the method says it should.
    pub go_straight: Option<fn() -> SignInRegistryFuture<Option<String>>>,
    /// What a new account gets from this method.
    pub set_up_new_account: Option<fn(SignInRegistryNewAccount) -> SignInRegistryFuture<()>>,
    /// Forget what the method holds for a user who is erased.
    pub forget: Option<fn(Uuid) -> SignInRegistryFuture<()>>,
    /// Whether the user has a credential of their own that a provider did not vouch for.
    pub has_own_credential: Option<fn(Uuid) -> SignInRegistryFuture<bool>>,
    /// What a signed-in person can connect to their account through this method, and what is connected already (a company login to an account made another way).
    pub account_links: Option<SignInRegistryAccountLinks>,
}

impl SignInMethodRegistration {
    #[must_use]
    pub const fn new(
        key: &'static str,
        order: u32,
        switch: SignInRegistrySwitch,
        setting: fn() -> SignInRegistrySetting,
    ) -> Self {
        Self {
            key,
            order,
            switch,
            setting,
            signs_up: false,
            takes_sign_up_secret: false,
            on_from_the_start: false,
            group: SignInRegistryGroup::Email,
            works_now: None,
            page_data: None,
            sign_up_page_data: None,
            on_phone: false,
            next_step: None,
            decides_by_address_now: None,
            fills_email_field: false,
            go_straight: None,
            set_up_new_account: None,
            forget: None,
            has_own_credential: None,
            account_links: None,
        }
    }

    #[must_use]
    pub const fn signing_up(mut self) -> Self {
        self.signs_up = true;
        self
    }

    #[must_use]
    pub const fn in_group(mut self, group: SignInRegistryGroup) -> Self {
        self.group = group;
        self
    }

    #[must_use]
    pub const fn with_page(mut self, page_data: fn() -> SignInRegistryFuture<Option<serde_json::Value>>) -> Self {
        self.page_data = Some(page_data);
        self
    }

    #[must_use]
    pub const fn with_sign_up_page(
        mut self,
        sign_up_page_data: fn() -> SignInRegistryFuture<Option<serde_json::Value>>,
    ) -> Self {
        self.sign_up_page_data = Some(sign_up_page_data);
        self
    }

    #[must_use]
    pub const fn on_the_phone(mut self) -> Self {
        self.on_phone = true;
        self
    }

    #[must_use]
    pub const fn with_next_step(
        mut self,
        next_step: SignInRegistryNextStep,
        decides_by_address_now: fn() -> SignInRegistryFuture<bool>,
    ) -> Self {
        self.next_step = Some(next_step);
        self.decides_by_address_now = Some(decides_by_address_now);
        self
    }

    #[must_use]
    pub const fn with_go_straight(mut self, go_straight: fn() -> SignInRegistryFuture<Option<String>>) -> Self {
        self.go_straight = Some(go_straight);
        self
    }

    #[must_use]
    pub const fn with_works_now(mut self, works_now: fn() -> SignInRegistryFuture<SignInWorking>) -> Self {
        self.works_now = Some(works_now);
        self
    }

    #[must_use]
    pub const fn filling_the_email_field(mut self) -> Self {
        self.fills_email_field = true;
        self
    }

    #[must_use]
    pub const fn taking_the_sign_up_secret(mut self) -> Self {
        self.takes_sign_up_secret = true;
        self
    }

    #[must_use]
    pub const fn on_from_the_start(mut self) -> Self {
        self.on_from_the_start = true;
        self
    }

    #[must_use]
    pub const fn with_set_up_new_account(
        mut self,
        set_up_new_account: fn(SignInRegistryNewAccount) -> SignInRegistryFuture<()>,
    ) -> Self {
        self.set_up_new_account = Some(set_up_new_account);
        self
    }

    #[must_use]
    pub const fn with_forget(mut self, forget: fn(Uuid) -> SignInRegistryFuture<()>) -> Self {
        self.forget = Some(forget);
        self
    }

    #[must_use]
    pub const fn with_has_own_credential(mut self, has_own_credential: fn(Uuid) -> SignInRegistryFuture<bool>) -> Self {
        self.has_own_credential = Some(has_own_credential);
        self
    }

    #[must_use]
    pub const fn with_account_links(mut self, account_links: SignInRegistryAccountLinks) -> Self {
        self.account_links = Some(account_links);
        self
    }
}

inventory::collect!(SignInMethodRegistration);
