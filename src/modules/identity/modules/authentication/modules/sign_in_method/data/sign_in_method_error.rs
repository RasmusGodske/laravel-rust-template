/// Why a sign-in page or action did not happen.
#[derive(Debug)]
pub enum SignInMethodError {
    NotFound,
    Framework(laravel::Error),
}

impl From<laravel::Error> for SignInMethodError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<SignInMethodError> for laravel::Error {
    fn from(error: SignInMethodError) -> Self {
        match error {
            SignInMethodError::NotFound => laravel::abort(404),
            SignInMethodError::Framework(error) => error,
        }
    }
}
