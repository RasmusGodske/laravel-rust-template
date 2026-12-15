use laravel::str::Uuid;

use crate::modules::identity::modules::user::config::UserConfig;

/// Every read of the list of erased people. It does not care who asks.
pub(in crate::modules::identity::modules::user) struct ErasedUserIdQueryService;

impl ErasedUserIdQueryService {
    /// The ids on the list, oldest first. A missing file is an empty list.
    pub(in crate::modules::identity::modules::user) fn all() -> Vec<Uuid> {
        let path = laravel::config().section::<UserConfig>().erased_ids_file.clone();
        std::fs::read_to_string(path)
            .unwrap_or_default()
            .lines()
            .filter_map(|line| line.split_whitespace().next()?.parse().ok())
            .collect()
    }
}
