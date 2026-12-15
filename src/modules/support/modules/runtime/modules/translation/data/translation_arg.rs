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
    fn from(value: i64) -> Self {
        // Counts shown to people are small; a bigger number is shown as the biggest the plural rules need.
        Self::Number(f64::from(i32::try_from(value).unwrap_or(i32::MAX)))
    }
}

impl From<usize> for TranslationArg {
    fn from(value: usize) -> Self {
        Self::Number(f64::from(u32::try_from(value).unwrap_or(u32::MAX)))
    }
}
