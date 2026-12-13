mod app;
pub mod config;
pub mod modules;
pub mod routes;
mod schedule;
#[cfg(feature = "dev-tools")]
#[path = "../database/seeders/mod.rs"]
pub mod seeders;

pub use app::{configure, create};
