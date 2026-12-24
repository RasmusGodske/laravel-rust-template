import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

export const usersFixture: IdentityUserUsers = {
    breadcrumbs: [{ label: 'Users', href: null }],
    invite_check: { refusal: null },
    users: [
        { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com', is_admin: true, disabled: false, erased: false },
        { id: 'u2', name: 'Grace Hopper', email: 'grace@example.com', is_admin: false, disabled: true, erased: false },
        {
            id: 'u3',
            name: 'Erased user',
            email: 'erased-u3@erased.invalid',
            is_admin: false,
            disabled: true,
            erased: true,
        },
    ],
};

export const usersEmptyFixture: IdentityUserUsers = { ...usersFixture, users: [] };
export const usersClosedFixture: IdentityUserUsers = {
    ...usersFixture,
    invite_check: { refusal: { reason_key: 'user.invitations_closed', message: 'Invitations are closed.' } },
};
