import { describe, expect, it } from 'vitest';
import { listedUsers, statusOf, type UserListing } from './listedUsers';
import { usersFixture } from './UsersPurePage.fixtures';

const all: UserListing = { search: '', role: null, status: null, sort: { key: 'name', dir: 'asc' } };
const names = (listing: Partial<UserListing>) =>
    listedUsers(usersFixture.users, { ...all, ...listing }).map((user) => user.name);

describe('listedUsers', () => {
    it('lists everyone by name when nothing narrows it, and can turn the order round or sort by email', () => {
        expect(names({})).toEqual(['Ada Lovelace', 'Erased user', 'Grace Hopper']);
        expect(names({ sort: { key: 'name', dir: 'desc' } })).toEqual(['Grace Hopper', 'Erased user', 'Ada Lovelace']);
        expect(names({ sort: { key: 'email', dir: 'asc' } })).toEqual(['Ada Lovelace', 'Erased user', 'Grace Hopper']);
    });

    it('narrows by role: the admin, or the members', () => {
        expect(names({ role: 'admin' })).toEqual(['Ada Lovelace']);
        expect(names({ role: 'member' })).toEqual(['Erased user', 'Grace Hopper']);
    });

    it('narrows by status, an erased user being erased whatever else is true of them', () => {
        expect(names({ status: 'active' })).toEqual(['Ada Lovelace']);
        expect(names({ status: 'disabled' })).toEqual(['Grace Hopper']);
        expect(names({ status: 'erased' })).toEqual(['Erased user']);
        expect(statusOf(usersFixture.users.find((user) => user.erased)!)).toBe('erased');
    });

    it('combines the search and both filters, and finds nothing when they do not meet', () => {
        expect(names({ search: 'GRACE', role: 'member', status: 'disabled' })).toEqual(['Grace Hopper']);
        expect(names({ search: 'grace', role: 'admin' })).toEqual([]);
    });
});
