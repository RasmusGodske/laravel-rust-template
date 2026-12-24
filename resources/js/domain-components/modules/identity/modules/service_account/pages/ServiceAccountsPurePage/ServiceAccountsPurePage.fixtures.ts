import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

export const serviceAccountsFixture: IdentityServiceAccountServiceAccounts = {
    breadcrumbs: [{ label: 'Service accounts', href: null }],
    accounts: [
        { id: 'a1', name: 'Deployer', disabled: false },
        { id: 'a2', name: 'Old importer', disabled: true },
    ],
    create_check: { refusal: null },
    new_secret: null,
};

export const serviceAccountsNewTokenFixture: IdentityServiceAccountServiceAccounts = {
    ...serviceAccountsFixture,
    new_secret: 'tok_example',
};

export const serviceAccountsEmptyFixture: IdentityServiceAccountServiceAccounts = {
    ...serviceAccountsFixture,
    accounts: [],
};

export const serviceAccountsClosedFixture: IdentityServiceAccountServiceAccounts = {
    ...serviceAccountsFixture,
    create_check: {
        refusal: { reason_key: 'service_account.admin_only', message: 'Only an admin can manage service accounts.' },
    },
};
