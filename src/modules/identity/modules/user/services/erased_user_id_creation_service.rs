use std::io::Write;

use laravel::str::Uuid;

use crate::modules::identity::modules::user::config::UserConfig;

/// The one place the list of erased people is written: ids and dates only, never a name. It is appended to and never edited, and it is
/// read after a restore so nobody who asked to be erased comes back.
pub(in crate::modules::identity::modules::user) struct ErasedUserIdCreationService;

impl ErasedUserIdCreationService {
    pub(in crate::modules::identity::modules::user) fn record(user_id: Uuid) -> laravel::Result<()> {
        let path = laravel::config().section::<UserConfig>().erased_ids_file.clone();
        if let Some(parent) = std::path::Path::new(&path).parent() {
            std::fs::create_dir_all(parent).map_err(laravel::Error::from)?;
        }
        let mut file = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&path)
            .map_err(laravel::Error::from)?;
        writeln!(file, "{user_id} {}", laravel::now().to_string()).map_err(laravel::Error::from)?;
        Ok(())
    }
}
