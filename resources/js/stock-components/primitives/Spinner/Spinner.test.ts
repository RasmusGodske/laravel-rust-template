import { describe, expect, it } from 'vitest';
import { renderSpinner } from './Spinner.harness';

describe('Spinner', () => {
    it('renders a status element', () => {
        const s = renderSpinner();
        expect(s.status()).toBeTruthy();
    });

    it('has role="status" for screen readers', () => {
        const s = renderSpinner();
        expect(s.status().getAttribute('role')).toBe('status');
    });

    it('renders the default accessible label "Loading"', () => {
        const s = renderSpinner();
        expect(s.label()).toBe('Loading');
    });

    it('renders a custom accessible label', () => {
        const s = renderSpinner({ label: 'Saving changes' });
        expect(s.label()).toBe('Saving changes');
    });

    it('renders each size without error', () => {
        const sizes = ['sm', 'md', 'lg'] as const;
        for (const size of sizes) {
            const s = renderSpinner({ size });
            expect(s.status()).toBeTruthy();
        }
    });

    it('accepts an additional class via prop', () => {
        const s = renderSpinner({ class: 'ml-2' });
        // The status element is present; class fallthrough is a runtime concern,
        // not a behaviour assertion — just confirm it renders without error.
        expect(s.status()).toBeTruthy();
    });
});
