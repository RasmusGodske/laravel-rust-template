/// Where the connected page of an Inertia component lives, so the first visit can preload it: the component
/// `identity/user/Profile` is `connected-components/modules/identity/modules/user/Profile.vue`, a nested module sitting under
/// `modules/`, as `resources/js/app.ts` resolves it.
pub(in crate::modules::web_shell) struct WebShellPageFileQueryService;

impl WebShellPageFileQueryService {
    pub(in crate::modules::web_shell) fn of(component: &str) -> String {
        let mut segments: Vec<&str> = component.split('/').collect();
        let page = segments.pop().unwrap_or_default();
        let folders = segments.join("/modules/");
        format!("resources/js/connected-components/modules/{folders}/{page}.vue")
    }
}

#[cfg(test)]
mod tests {
    use super::WebShellPageFileQueryService;

    #[test]
    fn a_nested_module_sits_under_modules() {
        assert_eq!(
            WebShellPageFileQueryService::of("car/Index"),
            "resources/js/connected-components/modules/car/Index.vue"
        );
        assert_eq!(
            WebShellPageFileQueryService::of("identity/authentication/sign_in_method/SignIn"),
            "resources/js/connected-components/modules/identity/modules/authentication/modules/sign_in_method/SignIn.vue"
        );
    }
}
