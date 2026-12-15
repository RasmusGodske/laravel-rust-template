import type { IdentityAuthenticationSignInStepSecondFactor } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/generated/pages';

export const secondFactorFixture: IdentityAuthenticationSignInStepSecondFactor = {
    breadcrumbs: [{ label: "Verify it's you", href: null }],
    factors: [
        { id: 'f1', kind: 'email_code', name: 'Email codes', added_at: '2026-01-10', last_used_at: null },
        { id: 'f2', kind: 'authenticator_code', name: 'Authenticator app', added_at: '2026-01-11', last_used_at: null },
        { id: 'f3', kind: 'passkey', name: "Martin's iPhone", added_at: '2026-01-12', last_used_at: '2026-01-14' },
    ],
    setup_kinds: [],
    link_token: null,
};

export const secondFactorLinkFixture: IdentityAuthenticationSignInStepSecondFactor = {
    ...secondFactorFixture,
    link_token: 'secret-from-the-link',
};

export const secondFactorSetupFixture: IdentityAuthenticationSignInStepSecondFactor = {
    ...secondFactorFixture,
    factors: [],
    setup_kinds: ['authenticator_code', 'email_code', 'passkey'],
};
