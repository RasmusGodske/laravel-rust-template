import { describe, expect, it } from 'vitest';
import { within } from '@testing-library/vue';
import { renderBanner, renderBannerWithAction } from './Banner.harness';

describe('Banner', () => {
    describe('default slot', () => {
        it('renders the message text', () => {
            const b = renderBanner('Your account is in onboarding mode');
            expect(b.text()).toContain('Your account is in onboarding mode');
        });

        it('renders an inline link inside the message slot', () => {
            const b = renderBanner('Account is in onboarding mode. <a href="/help">Learn more</a>.');
            const scope = within(b.container as HTMLElement);
            expect(scope.getByRole('link', { name: 'Learn more' })).toBeTruthy();
        });
    });

    describe('#action slot', () => {
        it('renders the action slot when provided', () => {
            const b = renderBannerWithAction('Demo mode active', '<button type="button">Switch Back</button>');
            const scope = within(b.container as HTMLElement);
            expect(scope.getByRole('button', { name: 'Switch Back' })).toBeTruthy();
        });

        it('does not render any action button when the slot is absent', () => {
            const b = renderBanner('No action here');
            const scope = within(b.container as HTMLElement);
            expect(scope.queryByRole('button')).toBeNull();
        });
    });

    describe('ARIA role', () => {
        it('has role="status" by default', () => {
            const b = renderBanner('Status message');
            expect(b.banner().getAttribute('role')).toBe('status');
        });

        it('allows role to be overridden via attrs fallthrough', () => {
            const b = renderBanner('Urgent message', { role: 'alert' });
            const scope = within(b.container as HTMLElement);
            expect(scope.getByRole('alert')).toBeTruthy();
        });
    });

    describe('intent prop', () => {
        it('renders each intent without error', () => {
            const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
            for (const intent of intents) {
                const b = renderBanner(`${intent} message`, { intent });
                expect(b.banner()).toBeTruthy();
            }
        });

        it('defaults to warning intent (renders without an intent prop)', () => {
            const b = renderBanner('Default intent banner');
            expect(b.banner()).toBeTruthy();
        });
    });
});
