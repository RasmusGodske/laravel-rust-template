import { describe, expect, it } from 'vitest';
import { renderFieldWithInput, renderTwoFields } from './FormField.harness';

/**
 * FormField provide/inject contract. This is the behavioral replacement for the
 * old dev-route browser WiringTest: it proves the wiring FormField delivers to
 * the control it wraps — id/label association, error → aria-invalid +
 * aria-describedby, and required → aria-required — with no route, layout, or auth.
 *
 * It asserts BEHAVIOR and ARIA, never classes or markup, so a restyle is a no-op
 * for these tests.
 */
describe('FormField wiring', () => {
    it('wires its generated id to the control so the <label for> targets it', () => {
        const f = renderFieldWithInput();

        // getByLabelText resolves the label's `for` to an element id; if that
        // element is the same node role-resolves to, the association holds.
        expect(f.inputByLabel('Email')).toBe(f.input());
        expect(f.input().id).not.toBe('');
    });

    it('honors an explicit id prop, wiring that id to both label and control', () => {
        const f = renderFieldWithInput({ id: 'custom-id' });

        expect(f.id()).toBe('custom-id');
        expect(f.inputByLabel('Email')).toBe(f.input());
    });

    describe('error state', () => {
        it('flips the control to aria-invalid and links the message via aria-describedby', () => {
            const f = renderFieldWithInput({ error: 'Amount is required' });

            expect(f.isInvalid()).toBe(true);
            expect(f.describedBy()).toBe(`${f.id()}-error`);
            expect(f.errorText()).toBe('Amount is required');
        });

        it('accepts an array of errors and surfaces the first as the message', () => {
            const f = renderFieldWithInput({ error: ['First problem', 'Second problem'] });

            expect(f.isInvalid()).toBe(true);
            expect(f.describedBy()).toBe(`${f.id()}-error`);
            expect(f.errorText()).toBe('First problem');
        });

        it('treats an empty-string error as no error (not invalid)', () => {
            const f = renderFieldWithInput({ error: '' });

            expect(f.isInvalid()).toBe(false);
            expect(f.describedBy()).toBeNull();
            expect(f.errorText()).toBeNull();
        });
    });

    describe('required state', () => {
        it('propagates aria-required to the control from the field, not a native attr', () => {
            expect(renderFieldWithInput({ required: true }).isRequired()).toBe(true);
        });

        it('exposes no aria-required when the field is not required', () => {
            expect(renderFieldWithInput().isRequired()).toBe(false);
        });
    });

    describe('hint', () => {
        it('links a hint via aria-describedby when there is no error', () => {
            const f = renderFieldWithInput({ hint: 'Your full name' });

            expect(f.isInvalid()).toBe(false);
            expect(f.describedBy()).toBe(`${f.id()}-hint`);
        });

        it('prefers the error over the hint for aria-describedby when both are present', () => {
            const f = renderFieldWithInput({ hint: 'Your full name', error: 'Required' });

            expect(f.describedBy()).toBe(`${f.id()}-error`);
        });
    });

    it('generates a unique id per instance so two fields never collide', () => {
        const { inputs } = renderTwoFields();

        expect(inputs).toHaveLength(2);
        expect(inputs[0].id).not.toBe(inputs[1].id);
    });
});
