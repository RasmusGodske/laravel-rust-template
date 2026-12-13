import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

export const serviceAccountsFixture: IdentityServiceAccountServiceAccounts = {
    breadcrumbs: [{ label: 'Service accounts', href: null }],
    accounts: [
        { id: 'a1', name: 'Deployer', disabled: false },
        { id: 'a2', name: 'Old importer', disabled: true },
    ],
    new_secret: null,
};

export const serviceAccountsNewTokenFixture: IdentityServiceAccountServiceAccounts = {
    ...serviceAccountsFixture,
    new_secret: 'tok_example',
};
