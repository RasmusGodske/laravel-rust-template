import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

export const signUpFixture: IdentityAuthenticationSignInMethodSignUp = {
    breadcrumbs: [{ label: 'Sign up', href: null }],
    password: true,
};
export const signUpWithoutPasswordFixture: IdentityAuthenticationSignInMethodSignUp = {
    ...signUpFixture,
    password: false,
};
