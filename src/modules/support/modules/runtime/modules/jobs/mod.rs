mod data;
// The role folder is `jobs/`, and so is this module: a path keeps clippy's module_inception quiet.
mod public;
#[path = "jobs/mod.rs"]
mod role_jobs;

pub use public::*;
