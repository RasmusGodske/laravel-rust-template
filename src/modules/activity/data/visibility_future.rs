use std::future::Future;
use std::pin::Pin;

pub type VisibilityFuture<'a> = Pin<Box<dyn Future<Output = bool> + Send + 'a>>;
