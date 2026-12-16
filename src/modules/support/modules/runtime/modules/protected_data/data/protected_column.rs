use std::future::Future;
use std::pin::Pin;

/// What a column's work answers: a count, or where the next batch starts.
pub type ProtectedColumnFuture<T> = Pin<Box<dyn Future<Output = laravel::Result<T>> + Send>>;

/// How a module says "this column of mine is encrypted": submit one with `inventory::submit!`.
pub struct ProtectedColumn {
    /// The column, as `table.column`.
    pub name: &'static str,
    /// How many stored values were written with a previous key.
    pub count_on_previous_key: fn() -> ProtectedColumnFuture<u64>,
    /// Re-encrypts up to `limit` values after `after` (an id) with the current key; answers the position to resume from, or nothing
    /// when the end was reached.
    pub reencrypt_from: fn(Option<String>, usize) -> ProtectedColumnFuture<Option<String>>,
}

inventory::collect!(ProtectedColumn);
