---
description: Every log event of the app, generated from the code by `npm run log-events:generate`; never written by hand.
---

# Log events

Generated from every `log_event!` in `src/`: do not edit. A line is named `<module>.<what_happened>`, takes its details as fields, and is written only with the macro of the
[log_event module](../src/modules/support/modules/runtime/modules/log_event/README.md).

| Event | Level | Written in |
| --- | --- | --- |
| `app_name.not_set` | warn | `src/modules/support/modules/runtime/modules/app_name/services/app_name_provider_service.rs` |
| `app_version.started` | info | `src/modules/support/modules/runtime/modules/app_version/services/app_version_provider_service.rs` |
| `backup_monitor.check_started` | info | `src/modules/support/modules/runtime/modules/backup_monitor/jobs/backup_check_job.rs` |
| `error_tracking.unreachable` | warn | `src/modules/support/modules/runtime/modules/error_tracking/services/error_report_delivery_service.rs` |
| `job_monitor.unreachable` | warn | `src/modules/support/modules/runtime/modules/job_monitor/services/monitor_check_in_service.rs` |
| `jobs.queued` | info | `src/modules/support/modules/runtime/modules/jobs/jobs/dispatch.rs` |
| `oidc.email_domains_invalid` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/oidc_environment_provider_service.rs` |
| `oidc.email_not_vouched` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/on_behalf/oidc_sign_in_creation_on_behalf_service.rs` |
| `oidc.link_not_started` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/on_behalf/oidc_link_creation_on_behalf_service.rs` |
| `oidc.link_refused` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/on_behalf/oidc_link_creation_on_behalf_service.rs` |
| `oidc.provider_key_invalid` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/oidc_environment_provider_service.rs` |
| `oidc.secret_file_unreadable` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/oidc_environment_provider_service.rs` |
| `oidc.session_check_run` | info | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/jobs/oidc_session_check_job.rs` |
| `oidc.session_check_unknown` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/oidc_session_check_service.rs` |
| `oidc.session_ended` | info | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/oidc_session_check_service.rs` |
| `oidc.sign_in_failed` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/on_behalf/oidc_sign_in_creation_on_behalf_service.rs` |
| `oidc.sign_in_not_started` | warn | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/services/on_behalf/oidc_sign_in_query_on_behalf_service.rs` |
| `protected_data.reencrypt_run` | info | `src/modules/support/modules/runtime/modules/protected_data/jobs/protected_data_reencrypt_job.rs` |
| `sign_in_method.no_way_to_sign_in` | error | `src/modules/identity/modules/authentication/modules/sign_in_method/data_views/sign_in_method_sign_in_data_view.rs` |
| `sign_in_setting.unknown_method_ignored` | warn | `src/modules/identity/modules/authentication/modules/sign_in_setting/services/sign_in_setting_notice_service.rs` |
| `translation.missing` | warn | `src/modules/support/modules/runtime/modules/translation/services/translation_query_service.rs` |
