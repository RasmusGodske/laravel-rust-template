import type { IdentityAuthenticationSignInMethodMagicLinkMagicLink } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/pages';

export const magicLinkFixture: IdentityAuthenticationSignInMethodMagicLinkMagicLink = {
    breadcrumbs: [{ label: 'Sign in', href: null }],
    token: 'abc',
    usable: true,
};
export const magicLinkSpentFixture: IdentityAuthenticationSignInMethodMagicLinkMagicLink = {
    ...magicLinkFixture,
    usable: false,
};
