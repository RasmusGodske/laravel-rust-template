import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

export const signInFixture: IdentityAuthenticationSignInMethodSignIn = {
    breadcrumbs: [{ label: 'Sign in', href: null }],
    password: true,
    magic_link: true,
    passkey: true,
    method_buttons: [{ label: 'Google', href: '/auth/sign-in/oidc/google' }],
    sign_up_check: { refusal: { reason_key: 'sign_in_method.sign_up_closed', message: 'Sign-up is closed.' } },
};

export const signInPasswordOnlyFixture: IdentityAuthenticationSignInMethodSignIn = {
    ...signInFixture,
    magic_link: false,
    passkey: false,
    method_buttons: [],
};
