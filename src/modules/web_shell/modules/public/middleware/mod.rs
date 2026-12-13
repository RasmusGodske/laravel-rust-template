// Named apart from the middleware it holds, so the glob below hides nothing.
#[path = "in_public_shell.rs"]
mod in_public_shell_file;

pub use self::in_public_shell_file::*;
