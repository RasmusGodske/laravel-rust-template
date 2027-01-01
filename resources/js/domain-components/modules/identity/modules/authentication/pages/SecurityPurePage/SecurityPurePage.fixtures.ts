import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

export const securityFixture: IdentityAuthenticationSecurity = {
    section: '',
    limits: { token_name_max_length: 120, token_days_max: 365, passkey_name_max_length: 60 },
    email: 'martin@example.com',
    breadcrumbs: [{ label: 'Security', href: null }],
    sessions: [
        {
            id: 's1',
            method: 'password',
            method_label: 'Password',
            device: 'Firefox on Linux',
            ip_address: '203.0.113.7',
            last_seen_at: '2026-01-15 12:00',
            current: true,
        },
        {
            id: 's2',
            method: 'magic_link',
            method_label: 'Email link',
            device: '',
            ip_address: '',
            last_seen_at: '2026-01-14 08:00',
            current: false,
        },
    ],
    tokens: [
        {
            id: 't1',
            name: 'ci',
            expires_at: '2026-02-15',
            revoked: false,
            created_at: '2026-01-15 09:00',
            last_used_at: null,
        },
        {
            id: 't2',
            name: 'old',
            expires_at: '2026-01-01',
            revoked: true,
            created_at: '2025-12-01 09:00',
            last_used_at: null,
        },
    ],
    mcp_apps: [{ id: 'm1', name: 'Example client', connected_at: '2026-01-10', last_used_at: null, revoked: false }],
    new_secret: null,
    sign_in_methods: [
        { key: 'password', label: 'Password', description: 'Your email address and a password.', links: [] },
        { key: 'magic_link', label: 'Email link', description: 'A link we email you each time.', links: [] },
    ],
    factors: [
        { id: 'f1', kind: 'passkey', name: "Martin's iPhone", added_at: '2026-01-10', last_used_at: '2026-01-14' },
        { id: 'f2', kind: 'authenticator_code', name: 'Authenticator app', added_at: '2026-01-11', last_used_at: null },
    ],
    factor_activity: [{ at: '2026-01-14 09:00', what: 'used', kind: 'passkey', by_someone_else: false }],
    change_factors_check: { refusal: null },
    link_token: null,
};

export const securityStaleFixture: IdentityAuthenticationSecurity = {
    ...securityFixture,
    change_factors_check: { refusal: { reason_key: 'factor.verify_first', message: "Verify it's you first." } },
};

export const securityNoFactorsFixture: IdentityAuthenticationSecurity = {
    ...securityFixture,
    factors: [],
    factor_activity: [],
};

export const securityNewTokenFixture: IdentityAuthenticationSecurity = {
    ...securityFixture,
    new_secret: 'tok_example',
};

/** A company login that can be connected: one not yet, one already. */
export const securityWithAccountLinksFixture: IdentityAuthenticationSecurity = {
    ...securityFixture,
    sign_in_methods: [
        ...securityFixture.sign_in_methods,
        {
            key: 'oidc',
            label: 'Single sign-on',
            description: 'Your account at another service.',
            links: [
                { key: 'staff', label: 'Staff', linked: false, path: '/app/settings/security/oidc/staff/link' },
                { key: 'partners', label: 'Partners', linked: true, path: '/app/settings/security/oidc/partners/link' },
            ],
        },
    ],
};
