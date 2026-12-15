use laravel::config::Section;

/// Where the list of people erased on request is kept. It must live outside the database and its backups, so a restore cannot lose it:
/// a volume of its own, or a file the operator copies elsewhere.
#[derive(Clone, Debug, Section)]
pub struct UserConfig {
    #[env("ERASED_USER_IDS_FILE", default = "storage/app/erased-user-ids.txt")]
    pub erased_ids_file: String,
}
