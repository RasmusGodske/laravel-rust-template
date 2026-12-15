import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { renderProviderSignInButton } from './ProviderSignInButton.harness';

describe('ProviderSignInButton', () => {
    it('is a real link to the provider, named "Continue with Google"', () => {
        const button = renderProviderSignInButton({ provider: 'google', href: '/auth/google' });

        expect(button.link().getAttribute('href')).toBe('/auth/google');
        expect(button.link().textContent).toContain('Continue with Google');
    });

    it('is named "Continue with Microsoft" for Microsoft', () => {
        const button = renderProviderSignInButton({ provider: 'microsoft', href: '/auth/microsoft' });

        expect(button.link().getAttribute('href')).toBe('/auth/microsoft');
        expect(button.link().textContent).toContain('Continue with Microsoft');
    });

    it('draws the mark of its provider and hides it from screen readers', () => {
        const google = renderProviderSignInButton({ provider: 'google' });
        const mark = google.link().querySelector('svg');

        expect(mark?.getAttribute('aria-hidden')).toBe('true');
        expect(mark?.getAttribute('viewBox')).toBe('0 0 533.5 544.3');
        expect(renderProviderSignInButton({ provider: 'microsoft' }).link().querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 23 23');
    });

    it("hands a page's data-testid and click listener to the anchor", async () => {
        const onClick = vi.fn();
        const button = renderProviderSignInButton({ attrs: { 'data-testid': 'sign-in--google', onClick } });

        expect(button.link().getAttribute('data-testid')).toBe('sign-in--google');
        await fireEvent.click(button.link());
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
