use laravel::str::Uuid;

/// What the creation service writes for one entry.
pub(in crate::modules::activity) struct NewActivityEntry<'a> {
    pub(in crate::modules::activity) principal_kind: &'a str,
    pub(in crate::modules::activity) principal_id: Option<Uuid>,
    pub(in crate::modules::activity) performer_kind: &'a str,
    pub(in crate::modules::activity) performer_id: Option<String>,
    pub(in crate::modules::activity) event_key: &'a str,
    pub(in crate::modules::activity) subject_type: &'a str,
    pub(in crate::modules::activity) subject_id: &'a str,
    pub(in crate::modules::activity) description: &'a str,
    pub(in crate::modules::activity) payload: &'a str,
}
