import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { fakeParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/SignInPurePage/SignInPurePage.fixtures';

export { fakeParts };

export const mobileSignInFixture: IdentityAuthenticationSignInMethodMobileSignIn = {
    breadcrumbs: [{ label: 'Sign in', href: null }],
    ways: [{ key: 'first_email', group: 'email', order: 1, data: {}, fills_email_field: false }],
};

export const mobileSignInOffFixture: IdentityAuthenticationSignInMethodMobileSignIn = {
    ...mobileSignInFixture,
    ways: [],
};
