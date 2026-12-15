import { describe, expect, it } from 'vitest';
import { renderCallout } from './Callout.harness';

describe('Callout', () => {
    describe('body and title', () => {
        it('renders the body text', () => {
            const c = renderCallout('Records that no longer match stay synced.');
            expect(c.text()).toBe('Records that no longer match stay synced.');
        });

        it('renders the title as the first sentence of the same text run', () => {
            const c = renderCallout('Existing records are kept.', { title: 'Heads up.' });
            expect(c.text()).toBe('Heads up. Existing records are kept.');
        });

        it('supports an inline link in the body', () => {
            const c = renderCallout('Read <a href="/help">how filters work</a>.');
            expect(c.action('how filters work')).not.toBeNull();
        });
    });

    describe('#action slot', () => {
        it('renders the trailing action after the body', () => {
            const c = renderCallout('Filter saved.', {
                action: '<button type="button">Undo</button>',
            });
            expect(c.action('Undo')).not.toBeNull();
            expect(c.text()).toBe('Filter saved. Undo');
        });

        it('renders no action when the slot is absent', () => {
            const c = renderCallout('Filter saved.');
            expect(c.action('Undo')).toBeNull();
        });
    });

    describe('icon', () => {
        it('shows the intent icon by default', () => {
            expect(renderCallout('Note').hasIcon()).toBe(true);
        });

        it('hides the icon when icon is false', () => {
            expect(renderCallout('Note', { icon: false }).hasIcon()).toBe(false);
        });

        it('renders every intent', () => {
            const intents = ['neutral', 'info', 'success', 'warning', 'destructive'] as const;
            for (const intent of intents) {
                const c = renderCallout(`${intent} note`, { intent });
                expect(c.text()).toBe(`${intent} note`);
                expect(c.hasIcon()).toBe(true);
            }
        });
    });

    describe('live announcements', () => {
        it('makes no announcement by default', () => {
            expect(renderCallout('Static note').liveRegion()).toBeNull();
        });

        it('is a polite status region when live is polite', () => {
            const c = renderCallout('Saved', { live: 'polite' });
            expect(c.liveRegion()?.getAttribute('role')).toBe('status');
        });

        it('is an assertive alert when live is assertive', () => {
            const c = renderCallout('Could not save', { live: 'assertive' });
            expect(c.liveRegion()?.getAttribute('role')).toBe('alert');
        });
    });
});
