// Named apart from the middleware it holds, so the glob below hides nothing.
#[path = "in_app_shell.rs"]
mod in_app_shell_file;

pub use self::in_app_shell_file::*;
