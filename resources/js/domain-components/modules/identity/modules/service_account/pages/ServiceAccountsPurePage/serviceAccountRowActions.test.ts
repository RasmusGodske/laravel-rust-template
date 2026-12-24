import { describe, expect, it } from 'vitest';
import { serviceAccountRowActions } from './serviceAccountRowActions';

const t = (key: string) => key.replace('identity-service-account-service-accounts-', '');

function choices() {
    const calls: unknown[][] = [];
    const record =
        (name: string) =>
        (...args: unknown[]) =>
            calls.push([name, ...args]);
    return { calls, createToken: record('createToken'), enable: record('enable'), disable: record('disable') };
}

describe('serviceAccountRowActions', () => {
    it('offers an enabled account a token and Disable, and each choice says which account', () => {
        const choose = choices();
        const actions = serviceAccountRowActions({ id: 's1', disabled: false }, t, choose);
        expect(actions.map((action) => action.label)).toEqual(['make-a-token', 'disable']);
        actions.forEach((action) => action.onSelect());
        expect(choose.calls).toEqual([
            ['createToken', 's1'],
            ['disable', 's1'],
        ]);
    });

    it('offers a disabled account Enable in place of Disable', () => {
        const choose = choices();
        const actions = serviceAccountRowActions({ id: 's2', disabled: true }, t, choose);
        expect(actions.map((action) => action.label)).toEqual(['make-a-token', 'enable']);
        actions[1]!.onSelect();
        expect(choose.calls).toEqual([['enable', 's2']]);
    });
});
