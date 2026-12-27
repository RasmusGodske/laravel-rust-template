use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodPlace;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistryWay,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;

/// The ways to sign in that are on **and work now**, as one of the pages made of them gets them: each with its key, its group and the data of its own part. The
/// sign-in page, the sign-up page and the phone's page ask the same registrations and the same settings, so they agree on what is there.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct SignInMethodWayQueryService;

impl SignInMethodWayQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) async fn of(
        place: SignInMethodPlace,
    ) -> laravel::Result<Vec<SignInRegistryWay>> {
        let settings = SignInSettingQueryService::current().await?;
        let mut ways = Vec::new();
        for registration in SignInRegistryQueryService::all() {
            if !settings.method_shown(registration.key) {
                continue;
            }
            let page_data = match place {
                SignInMethodPlace::SignIn => registration.page_data,
                SignInMethodPlace::SignUp => registration.sign_up_page_data,
                SignInMethodPlace::Phone => registration.page_data.filter(|_| registration.on_phone),
            };
            if let Some(page_data) = page_data
                && let Some(data) = page_data().await?
            {
                ways.push(SignInRegistryWay {
                    key: registration.key.to_owned(),
                    group: registration.group,
                    order: registration.order,
                    data,
                    fills_email_field: registration.fills_email_field,
                });
            }
        }
        Ok(ways)
    }
}
