// Named apart from the middleware it holds, so the glob below hides nothing.
#[path = "in_mobile_shell.rs"]
mod in_mobile_shell_file;

pub use self::in_mobile_shell_file::*;
