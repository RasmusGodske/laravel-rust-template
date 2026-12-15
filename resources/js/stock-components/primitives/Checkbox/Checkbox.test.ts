import { describe, expect, it } from 'vitest';
import { renderCheckbox, renderCheckboxInField } from './Checkbox.harness';

describe('Checkbox (standalone)', () => {
    it('is unchecked by default and toggles on click (v-model)', async () => {
        const c = renderCheckbox();
        expect(c.isChecked()).toBe(false);

        await c.toggle();
        expect(c.isChecked()).toBe(true);

        await c.toggle();
        expect(c.isChecked()).toBe(false);
    });

    it('reflects an initial checked model value', () => {
        expect(renderCheckbox({ modelValue: true }).isChecked()).toBe(true);
    });

    it('gets a stable id, overridable via the id prop', () => {
        expect(renderCheckbox().id()).not.toBe('');
        expect(renderCheckbox({ id: 'agree' }).id()).toBe('agree');
    });

    it('omits aria-invalid by default and sets it from the invalid prop', () => {
        expect(renderCheckbox().isInvalid()).toBe(false);
        expect(renderCheckbox().box().getAttribute('aria-invalid')).toBeNull();
        expect(renderCheckbox({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const c = renderCheckbox();
        expect(c.isRequired()).toBe(false);
        expect(c.describedBy()).toBeNull();
    });
});

describe('Checkbox (inside FormField)', () => {
    it('inherits invalid, required, and describedby from the field', () => {
        const c = renderCheckboxInField({ required: true, error: 'You must agree' });

        expect(c.isInvalid()).toBe(true);
        expect(c.isRequired()).toBe(true);
        expect(c.describedBy()).toBe(`${c.id()}-error`);
    });
});
