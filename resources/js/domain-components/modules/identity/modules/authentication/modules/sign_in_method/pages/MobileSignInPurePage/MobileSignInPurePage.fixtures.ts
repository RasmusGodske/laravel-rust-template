import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

export const mobileSignInFixture: IdentityAuthenticationSignInMethodMobileSignIn = {
    breadcrumbs: [{ label: 'Sign in', href: null }],
    password: true,
};

export const mobileSignInOffFixture: IdentityAuthenticationSignInMethodMobileSignIn = {
    ...mobileSignInFixture,
    password: false,
};
