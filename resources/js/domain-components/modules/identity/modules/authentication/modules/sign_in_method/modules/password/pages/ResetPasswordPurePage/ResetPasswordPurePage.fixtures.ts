import type { IdentityAuthenticationSignInMethodPasswordResetPassword } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/pages';

export const resetPasswordFixture: IdentityAuthenticationSignInMethodPasswordResetPassword = {
    breadcrumbs: [{ label: 'Reset', href: null }],
    token: 'abc',
    usable: true,
};
export const resetPasswordSpentFixture: IdentityAuthenticationSignInMethodPasswordResetPassword = {
    ...resetPasswordFixture,
    usable: false,
};
