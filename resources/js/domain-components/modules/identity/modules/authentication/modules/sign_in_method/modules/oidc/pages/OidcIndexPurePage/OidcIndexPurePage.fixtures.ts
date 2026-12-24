import type { IdentityAuthenticationSignInMethodOidcIndex } from '../../generated/pages';

export const oidcIndexFixture: IdentityAuthenticationSignInMethodOidcIndex = {
    breadcrumbs: [
        { label: 'Settings', href: '/app/settings' },
        { label: 'Sign-in', href: '/app/settings/sign-in' },
        { label: 'OpenID Connect providers', href: null },
    ],
    providers: [
        {
            key: 'staff',
            label: 'Staff',
            issuer: 'https://login.example.com',
            client_id: 'app',
            secret_is_set: true,
            groups_claim: 'groups',
            admin_group: 'admins',
            active: true,
            in_use: true,
            source: 'deployment',
            overridden: false,
            open_path: '/app/settings/sign-in/oidc/staff',
        },
        {
            key: 'partners',
            label: 'Partners',
            issuer: 'https://partners.example.com',
            client_id: 'app-partners',
            secret_is_set: true,
            groups_claim: 'groups',
            admin_group: '',
            active: true,
            in_use: true,
            source: 'saved',
            overridden: false,
            open_path: '/app/settings/sign-in/oidc/partners',
        },
        {
            key: 'staff',
            label: 'Staff (old)',
            issuer: 'https://old.example.com',
            client_id: 'old',
            secret_is_set: true,
            groups_claim: 'groups',
            admin_group: '',
            active: true,
            in_use: false,
            source: 'saved',
            overridden: true,
            open_path: '/app/settings/sign-in/oidc/staff',
        },
    ],
    go_straight: {
        name: 'oidc.go_straight',
        source: 'default',
        value: 'false',
        is_secret: false,
        is_set: true,
        environment_name: 'OIDC_GO_STRAIGHT',
    },
    create_check: { refusal: null },
    update_check: { refusal: null },
    create_path: '/app/settings/sign-in/oidc/create',
};

export const oidcIndexEmptyFixture: IdentityAuthenticationSignInMethodOidcIndex = {
    ...oidcIndexFixture,
    providers: [],
};
