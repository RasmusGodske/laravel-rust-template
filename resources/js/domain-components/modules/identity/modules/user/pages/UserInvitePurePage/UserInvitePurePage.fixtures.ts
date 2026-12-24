import type { IdentityUserUserInvite } from '@/domain-components/modules/identity/modules/user/generated/pages';

export const userInviteFixture: IdentityUserUserInvite = {
    breadcrumbs: [
        { label: 'Users', href: '/app/settings/users' },
        { label: 'Invite a user', href: null },
    ],
    invite_check: { refusal: null },
};

export const userInviteClosedFixture: IdentityUserUserInvite = {
    ...userInviteFixture,
    invite_check: { refusal: { reason_key: 'user.invitations_closed', message: 'Invitations are closed.' } },
};
