/// A setting a module declares: its name, the environment variable that sets it for the deployment, its default, whether it is a secret, and the rule a
/// saved value must keep. Declared once where the setting belongs, with `inventory::submit!`; nothing else about it is known to the module that uses it.
pub struct AppSettingDeclaration {
    /// The name it is read and saved under, namespaced by its module: `sign_in.methods`.
    pub name: &'static str,
    /// The environment variable that sets it for the whole deployment. A value that is not empty wins over what an administrator saved.
    pub environment_name: &'static str,
    /// What it is when nobody said: a value, or computed from what other modules registered (the methods on from the start).
    pub default_value: fn() -> String,
    /// A secret is kept encrypted and is never shown back, only whether it is set.
    pub secret: bool,
    /// The rule a saved value keeps: nothing when it is fine, else the translation key of what is wrong.
    pub check: fn(&str) -> Option<&'static str>,
}

inventory::collect!(AppSettingDeclaration);
