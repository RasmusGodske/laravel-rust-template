import type { IdentityUserUsers } from '@/domain-components/modules/identity/modules/user/generated/pages';

type UserListRow = IdentityUserUsers['users'][number];
export type UserStatus = 'active' | 'disabled' | 'erased';

/** A user's status as the list shows it: an erased user is erased whatever else is true, then disabled, else active. */
export const statusOf = (user: UserListRow): UserStatus =>
    user.erased ? 'erased' : user.disabled ? 'disabled' : 'active';

export interface UserListing {
    /** Text found in the name or the email, in any case. */
    search: string;
    role: 'admin' | 'member' | string | null;
    status: UserStatus | string | null;
    sort: { key: string; dir: 'asc' | 'desc' };
}

/** The users the list shows: those that match the search and both filters, in the order asked for (by name, or by email). */
export function listedUsers(users: UserListRow[], listing: UserListing): UserListRow[] {
    const needle = listing.search.trim().toLowerCase();
    const matching = users.filter(
        (user) =>
            (needle === '' || `${user.name} ${user.email}`.toLowerCase().includes(needle)) &&
            (listing.role === null || (user.is_admin ? 'admin' : 'member') === listing.role) &&
            (listing.status === null || statusOf(user) === listing.status),
    );
    const direction = listing.sort.dir === 'asc' ? 1 : -1;
    const key = (user: UserListRow) => (listing.sort.key === 'email' ? user.email : user.name).toLowerCase();

    return [...matching].sort((a, b) => (key(a) < key(b) ? -direction : key(a) > key(b) ? direction : 0));
}
