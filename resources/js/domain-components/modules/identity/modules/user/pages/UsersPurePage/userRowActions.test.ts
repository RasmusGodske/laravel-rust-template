import { describe, expect, it } from 'vitest';
import { userRowActions } from './userRowActions';
import { usersFixture } from './UsersPurePage.fixtures';

/** The choices of a row, each recording what it was called with. */
function choices() {
    const calls: unknown[][] = [];
    const record =
        (name: string) =>
        (...args: unknown[]) =>
            calls.push([name, ...args]);
    return {
        calls,
        activity: record('activity'),
        twoFactor: record('twoFactor'),
        setAdmin: record('setAdmin'),
        disable: record('disable'),
        enable: record('enable'),
        erase: record('erase'),
    };
}

const t = (key: string) => key.replace('identity-user-users-', '');
const [active, disabled, erased] = [
    { ...usersFixture.users.find((user) => !user.disabled && !user.erased)!, is_admin: false },
    usersFixture.users.find((user) => user.disabled && !user.erased)!,
    usersFixture.users.find((user) => user.erased)!,
];

describe('userRowActions', () => {
    it('offers an active member Activity, Two-factor, Make admin, Disable and Erase, each emitting its own choice with the user', () => {
        const choose = choices();
        const actions = userRowActions(active, t, choose);
        expect(actions.map((action) => action.label)).toEqual([
            'activity',
            'two-factor',
            'make-admin',
            'disable',
            'erase',
        ]);
        actions.forEach((action) => action.onSelect());
        expect(choose.calls).toEqual([
            ['activity', active.id],
            ['twoFactor', active.id],
            ['setAdmin', active.id, true],
            ['disable', active.id],
            ['erase', active.id],
        ]);
        expect(actions.at(-1)!.intent).toBe('destructive');
    });

    it('offers Enable in place of Disable for a disabled user, and Remove admin for an admin', () => {
        const choose = choices();
        const labels = userRowActions(disabled, t, choose).map((action) => action.label);
        expect(labels).toContain('enable');
        expect(labels).not.toContain('disable');
        const admin = { ...active, is_admin: true };
        const adminActions = userRowActions(admin, t, choose);
        adminActions.find((action) => action.label === 'remove-admin')!.onSelect();
        expect(choose.calls).toContainEqual(['setAdmin', admin.id, false]);
    });

    it('offers an erased user nothing but Activity and Two-factor: there is no person left to act on', () => {
        expect(userRowActions(erased, t, choices()).map((action) => action.label)).toEqual(['activity', 'two-factor']);
    });
});
