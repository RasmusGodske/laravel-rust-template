import { describe, expect, it } from 'vitest';
import { renderSwitch, renderSwitchInField } from './Switch.harness';

describe('Switch (standalone)', () => {
    it('exposes role="switch" and reflects its state via aria-checked', () => {
        expect(renderSwitch().control().getAttribute('role')).toBe('switch');
        expect(renderSwitch().isOn()).toBe(false);
        expect(renderSwitch({ modelValue: true }).isOn()).toBe(true);
    });

    it('toggles aria-checked on click (v-model)', async () => {
        const s = renderSwitch();

        await s.toggle();
        expect(s.isOn()).toBe(true);

        await s.toggle();
        expect(s.isOn()).toBe(false);
    });

    it('gets a stable id, overridable via the id prop', () => {
        expect(renderSwitch().id()).not.toBe('');
        expect(renderSwitch({ id: 'notify' }).id()).toBe('notify');
    });

    it('omits aria-invalid by default and sets it from the invalid prop', () => {
        expect(renderSwitch().isInvalid()).toBe(false);
        expect(renderSwitch().control().getAttribute('aria-invalid')).toBeNull();
        expect(renderSwitch({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const s = renderSwitch();
        expect(s.isRequired()).toBe(false);
        expect(s.describedBy()).toBeNull();
    });
});

describe('Switch (inside FormField)', () => {
    it('inherits invalid, required, and describedby from the field', () => {
        const s = renderSwitchInField({ required: true, error: 'Pick one' });

        expect(s.isInvalid()).toBe(true);
        expect(s.isRequired()).toBe(true);
        expect(s.describedBy()).toBe(`${s.id()}-error`);
    });
});

describe('Switch (a change handler that returns a request which rejects)', () => {
    /** The unhandled rejections the page raises while `run` goes on: vitest's own listeners are set aside, as they would fail the run. */
    async function unhandledWhile(run: () => Promise<void>): Promise<unknown[]> {
        const saved = process.listeners('unhandledRejection');
        const seen: unknown[] = [];
        process.removeAllListeners('unhandledRejection');
        process.on('unhandledRejection', reason => seen.push(reason));
        try {
            await run();
            await new Promise(resolve => setImmediate(resolve));
        } finally {
            process.removeAllListeners('unhandledRejection');
            saved.forEach(listener => process.on('unhandledRejection', listener));
        }

        return seen;
    }

    it('still surfaces a bug in the handler once: a TypeError is not swallowed', async () => {
        const bug = new TypeError('x is undefined');
        const seen = await unhandledWhile(() => renderSwitch({ onToggle: () => Promise.reject(bug) }).toggle());

        expect(seen).toEqual([bug]);
    });
});
