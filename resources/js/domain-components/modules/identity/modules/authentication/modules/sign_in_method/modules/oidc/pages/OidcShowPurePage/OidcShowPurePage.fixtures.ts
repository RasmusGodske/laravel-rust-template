import type { IdentityAuthenticationSignInMethodOidcShow } from '../../generated/pages';

export const oidcShowFixture: IdentityAuthenticationSignInMethodOidcShow = {
    breadcrumbs: [
        { label: 'Settings', href: '/app/settings' },
        { label: 'Sign-in', href: '/app/settings/sign-in' },
        { label: 'OpenID Connect providers', href: '/app/settings/sign-in/oidc' },
        { label: 'Partners', href: null },
    ],
    provider: {
        key: 'partners',
        label: 'Partners',
        issuer: 'https://partners.example.com',
        client_id: 'app-partners',
        secret_is_set: true,
        groups_claim: 'groups',
        admin_group: '',
        email_domains: '',
        active: true,
        in_use: true,
        source: 'saved',
        overridden: false,
        open_path: '/app/settings/sign-in/oidc/partners',
    },
    update_check: { refusal: null },
    delete_check: { refusal: null },
};

export const oidcShowByDeploymentFixture: IdentityAuthenticationSignInMethodOidcShow = {
    ...oidcShowFixture,
    provider: { ...oidcShowFixture.provider, key: 'staff', label: 'Staff', source: 'deployment' },
};
