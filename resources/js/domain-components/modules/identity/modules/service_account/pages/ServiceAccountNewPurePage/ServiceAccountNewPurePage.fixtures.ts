import type { IdentityServiceAccountServiceAccountNew } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

export const serviceAccountNewFixture: IdentityServiceAccountServiceAccountNew = {
    breadcrumbs: [
        { label: 'Service accounts', href: '/app/settings/service-accounts' },
        { label: 'Create service account', href: null },
    ],
    create_check: { refusal: null },
};

export const serviceAccountNewClosedFixture: IdentityServiceAccountServiceAccountNew = {
    ...serviceAccountNewFixture,
    create_check: {
        refusal: { reason_key: 'service_account.admin_only', message: 'Only an admin can manage service accounts.' },
    },
};
