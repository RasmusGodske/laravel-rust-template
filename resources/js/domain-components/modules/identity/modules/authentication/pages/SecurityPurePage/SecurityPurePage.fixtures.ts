import type { IdentityAuthenticationSecurity } from '@/domain-components/modules/identity/modules/authentication/generated/pages';

export const securityFixture: IdentityAuthenticationSecurity = {
    breadcrumbs: [{ label: 'Security', href: null }],
    sessions: [
        { id: 's1', method: 'password', last_seen_at: '2026-01-15 12:00', current: true },
        { id: 's2', method: 'magic_link', last_seen_at: '2026-01-14 08:00', current: false },
    ],
    tokens: [
        { id: 't1', name: 'ci', expires_at: '2026-02-15', revoked: false, last_used_at: null },
        { id: 't2', name: 'old', expires_at: '2026-01-01', revoked: true, last_used_at: null },
    ],
    mcp_apps: [{ id: 'm1', name: 'Example client', connected_at: '2026-01-10', last_used_at: null, revoked: false }],
    new_secret: null,
};

export const securityNewTokenFixture: IdentityAuthenticationSecurity = {
    ...securityFixture,
    new_secret: 'tok_example',
};
