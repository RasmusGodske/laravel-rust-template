import { describe, expect, it } from 'vitest';
import { renderTextarea, renderTextareaInField } from './Textarea.harness';

describe('Textarea (bare)', () => {
    it("applies the caller's classes and none of its own", () => {
        const t = renderTextarea({ bare: true, class: 'w-full rounded-lg' });
        expect(t.control().className).toBe('w-full rounded-lg');
    });
});

describe('Textarea (standalone)', () => {
    it('updates its model as the user types (v-model)', async () => {
        const t = renderTextarea();
        await t.type('hello\nworld');
        expect(t.value()).toBe('hello\nworld');
    });

    it('reflects an initial model value', () => {
        expect(renderTextarea({ modelValue: 'seed' }).value()).toBe('seed');
    });

    it('gets a stable id, overridable via the id prop', () => {
        expect(renderTextarea().id()).not.toBe('');
        expect(renderTextarea({ id: 'notes' }).id()).toBe('notes');
    });

    it('omits aria-invalid by default and sets it from the invalid prop', () => {
        expect(renderTextarea().isInvalid()).toBe(false);
        expect(renderTextarea().control().getAttribute('aria-invalid')).toBeNull();
        expect(renderTextarea({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const t = renderTextarea();
        expect(t.isRequired()).toBe(false);
        expect(t.describedBy()).toBeNull();
    });
});

describe('Textarea (inside FormField)', () => {
    it('inherits invalid, required, and describedby from the field', () => {
        const t = renderTextareaInField({ required: true, error: 'Notes are required' });

        expect(t.isInvalid()).toBe(true);
        expect(t.isRequired()).toBe(true);
        expect(t.describedBy()).toBe(`${t.id()}-error`);
    });
});
