//! The application's modules, grouped by what a person would call them. Each is a folder here with a README that says
//! what it is for and which modules it depends on; a module nests the modules that only serve it under its own
//! `modules/`. Declare a new top-level module here and nowhere else.

pub mod activity;
pub mod app_setting;
pub mod car;
pub mod identity;
pub mod mcp;
pub mod settings;
pub mod support;
pub mod web_shell;
