import type { IdentityAuthenticationFactorPersonFactors } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';

export const personFactorsFixture: IdentityAuthenticationFactorPersonFactors = {
    breadcrumbs: [{ label: 'Two-factor', href: null }],
    user_id: 'u1',
    factors: [
        { id: 'f1', kind: 'authenticator_code', name: 'Authenticator app', added_at: '2026-01-10', last_used_at: null },
        { id: 'f2', kind: 'passkey', name: "Martin's iPhone", added_at: '2026-01-11', last_used_at: '2026-01-14' },
    ],
    activity: [
        { at: '2026-01-14 09:00', what: 'used', kind: 'passkey', by_someone_else: false },
        { at: '2026-01-11 10:00', what: 'added', kind: 'passkey', by_someone_else: false },
    ],
    reset_check: { refusal: null },
};

export const personFactorsStaleFixture: IdentityAuthenticationFactorPersonFactors = {
    ...personFactorsFixture,
    reset_check: { refusal: { reason_key: 'factor.verify_first', message: "Verify it's you first." } },
};
