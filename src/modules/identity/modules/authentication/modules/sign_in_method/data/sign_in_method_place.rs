/// A page that is made of the ways to sign in: which of them a way has a part on.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) enum SignInMethodPlace {
    /// The sign-in page.
    SignIn,
    /// The sign-up page.
    SignUp,
    /// The phone's sign-in page.
    Phone,
}
