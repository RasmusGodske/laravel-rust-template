use app::modules::support::modules::runtime::modules::app_name::AppNameProviderService;

#[test]
fn the_app_warns_at_start_when_it_runs_in_production_with_no_name_of_its_own_and_only_then() {
    assert!(
        AppNameProviderService::should_warn("Laravel", true),
        "the framework's name in production is a warning"
    );
    assert!(AppNameProviderService::should_warn("  ", true), "an empty name too");
    assert!(
        !AppNameProviderService::should_warn("Bookings", true),
        "a name of its own is fine"
    );
    assert!(
        !AppNameProviderService::should_warn("Laravel", false),
        "a development machine is not warned"
    );
}
