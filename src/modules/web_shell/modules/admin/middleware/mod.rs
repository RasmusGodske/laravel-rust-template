// Named apart from the middleware it holds, so the glob below hides nothing.
#[path = "in_admin_shell.rs"]
mod in_admin_shell_file;

pub use self::in_admin_shell_file::*;
