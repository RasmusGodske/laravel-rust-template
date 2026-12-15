import { describe, expect, it } from 'vitest';
import { renderTextInput } from './TextInput.harness';

/**
 * Standalone TextInput contract — behavior the primitive must honor with NO
 * FormField present. FormField-driven wiring is covered in
 * Patterns/FormField/FormField.test.ts. These assert the inject null-fallback
 * branch (`prop ?? field ?? standalone`).
 */
describe('TextInput (standalone)', () => {
    it('gets a stable, non-empty id so a sibling <label for> can pair with it', () => {
        // The standalone fallback is useId(); we only assert it produced *an* id,
        // not its value (which is intentionally non-deterministic).
        expect(renderTextInput().id()).not.toBe('');
    });

    it('honors an explicit id prop over the generated fallback', () => {
        expect(renderTextInput({ id: 'solo' }).id()).toBe('solo');
    });

    it('is not invalid by default and omits the aria-invalid attribute', () => {
        const t = renderTextInput();
        expect(t.isInvalid()).toBe(false);
        expect(t.input().getAttribute('aria-invalid')).toBeNull();
    });

    it('reflects its own invalid prop as aria-invalid (the force-TRUE path)', () => {
        expect(renderTextInput({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const t = renderTextInput();
        expect(t.isRequired()).toBe(false);
        expect(t.describedBy()).toBeNull();
    });
});
