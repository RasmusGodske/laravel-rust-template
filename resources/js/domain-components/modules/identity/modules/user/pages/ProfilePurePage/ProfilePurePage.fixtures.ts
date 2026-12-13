import type { IdentityUserProfile } from '@/domain-components/modules/identity/modules/user/generated/pages';

export const profileFixture: IdentityUserProfile = {
    breadcrumbs: [{ label: 'Personal settings', href: null }],
    name: 'Ada Lovelace',
    email: 'ada@example.com',
};
