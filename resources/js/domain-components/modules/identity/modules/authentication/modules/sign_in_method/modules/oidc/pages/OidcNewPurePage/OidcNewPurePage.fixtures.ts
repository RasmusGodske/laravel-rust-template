import type { IdentityAuthenticationSignInMethodOidcNew } from '../../generated/pages';

export const oidcNewFixture: IdentityAuthenticationSignInMethodOidcNew = {
    breadcrumbs: [
        { label: 'Settings', href: '/app/settings' },
        { label: 'Sign-in', href: '/app/settings/sign-in' },
        { label: 'OpenID Connect providers', href: '/app/settings/sign-in/oidc' },
        { label: 'Create provider', href: null },
    ],
    create_check: { refusal: null },
};

export const oidcNewRefusedFixture: IdentityAuthenticationSignInMethodOidcNew = {
    ...oidcNewFixture,
    create_check: {
        refusal: { reason_key: 'oidc_provider.not_admin', message: 'Only an admin can manage providers.' },
    },
};
