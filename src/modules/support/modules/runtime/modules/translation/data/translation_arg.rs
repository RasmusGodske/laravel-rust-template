/// A value a message uses: text, or a number (which picks the plural form).
#[derive(Clone, Debug, PartialEq)]
pub enum TranslationArg {
    Text(String),
    Number(f64),
}

impl From<&str> for TranslationArg {
    fn from(value: &str) -> Self {
        Self::Text(value.to_owned())
    }
}

impl From<String> for TranslationArg {
    fn from(value: String) -> Self {
        Self::Text(value)
    }
}

impl From<i64> for TranslationArg {
    #[allow(clippy::cast_precision_loss, reason = "counts shown to people are small")]
    fn from(value: i64) -> Self {
        Self::Number(value as f64)
    }
}

impl From<usize> for TranslationArg {
    #[allow(clippy::cast_precision_loss, reason = "counts shown to people are small")]
    fn from(value: usize) -> Self {
        Self::Number(value as f64)
    }
}
