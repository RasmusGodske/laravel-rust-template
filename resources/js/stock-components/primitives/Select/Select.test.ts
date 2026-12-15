import { describe, expect, it } from 'vitest';
import { renderSelect, renderSelectInField } from './Select.harness';

/**
 * Select's isolated contract is the trigger wiring + placeholder. Opening the
 * menu and choosing an option needs real layout (reka-ui teleport + positioning)
 * → that's a Pest browser test, not Vitest. See the harness scope note.
 */
describe('Select (standalone)', () => {
    it('shows the placeholder on the trigger when no value is selected', () => {
        expect(renderSelect({ placeholder: 'Pick a status' }).triggerText()).toContain('Pick a status');
    });

    it('gets a stable id, overridable via the id prop', () => {
        expect(renderSelect().id()).not.toBe('');
        expect(renderSelect({ id: 'status' }).id()).toBe('status');
    });

    it('omits aria-invalid by default and sets it from the invalid prop', () => {
        expect(renderSelect().isInvalid()).toBe(false);
        expect(renderSelect().trigger().getAttribute('aria-invalid')).toBeNull();
        expect(renderSelect({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const s = renderSelect();
        expect(s.isRequired()).toBe(false);
        expect(s.describedBy()).toBeNull();
    });
});

describe('Select (inside FormField)', () => {
    it('inherits invalid, required, and describedby on the trigger from the field', () => {
        const s = renderSelectInField({ required: true, error: 'Status is required' });

        expect(s.isInvalid()).toBe(true);
        // required reaches the trigger because Select drives the reka root's
        // `required` prop (reka owns the trigger's aria-required). Regression guard:
        // a fallthrough aria-required would silently not work.
        expect(s.isRequired()).toBe(true);
        expect(s.describedBy()).toBe(`${s.id()}-error`);
    });
});
