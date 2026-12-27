/// How people sign in, as it is now: which methods are on and how people get an account, each resolved (the deployment's word, else what an administrator
/// saved, else the default). What a method needs beyond being on (a provider's address, say) is the method's own.
#[derive(Clone, Debug)]
pub struct SignInSettings {
    /// The methods the setting switches on.
    pub methods: Vec<String>,
    /// The methods that are on by their own rule (not ticked), by key.
    pub methods_on_by_their_own_rule: Vec<String>,
    /// The methods an account made by signing up can sign in with (each says so in its registration).
    pub sign_up_methods: Vec<String>,
    pub sign_up: String,
}

impl SignInSettings {
    /// The environment variable that sets which methods are on for a deployment.
    pub const METHODS_VARIABLE: &'static str = "AUTH_METHODS";

    /// Whether a method is switched on.
    #[must_use]
    pub fn method_enabled(&self, method: &str) -> bool {
        self.methods
            .iter()
            .chain(self.methods_on_by_their_own_rule.iter())
            .any(|enabled| enabled == method)
    }

    /// Whether anyone could still sign in if this method, which is on by its own rule, went off: a ticked method, or another such method, remains. With none,
    /// nobody could sign in.
    #[must_use]
    pub fn would_anyone_sign_in_without(&self, method: &str) -> bool {
        !self.methods.is_empty() || self.methods_on_by_their_own_rule.iter().any(|on| on != method)
    }

    /// Whether anyone may create their own account.
    #[must_use]
    pub fn open_sign_up(&self) -> bool {
        matches!(self.sign_up.as_str(), "open" | "both")
    }

    /// Whether anyone may sign up: sign-up is open, and a method that an account made by signing up can sign in with (a password or a link, say) is on. With only a
    /// provider on, the account is made at the first sign-in and there is nothing to sign up for.
    #[must_use]
    pub fn sign_up_is_open(&self) -> bool {
        self.open_sign_up() && self.sign_up_methods.iter().any(|method| self.method_enabled(method))
    }

    /// Whether an admin may create users.
    #[must_use]
    pub fn invitations(&self) -> bool {
        matches!(self.sign_up.as_str(), "invite_only" | "both")
    }

    /// Whether one method is the only way in. Then nobody signs up, and a method that makes accounts at the first sign-in is the one that does.
    #[must_use]
    pub fn is_the_only_way_in(&self, method: &str) -> bool {
        self.methods.len() + self.methods_on_by_their_own_rule.len() == 1 && self.method_enabled(method)
    }
}
