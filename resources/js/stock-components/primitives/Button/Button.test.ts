import { render, within } from '@testing-library/vue';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './index';
import { renderButton } from './Button.harness';

describe('Button', () => {
    describe('a click handler that rejects', () => {
        // A rejection that is not swallowed reaches the UI SDK, which reports it to the console (and the browser to Sentry).
        const reported: string[] = [];
        const clickedWith = async (error: Error): Promise<void> => {
            reported.length = 0;
            const log = (...args: unknown[]): number => reported.push(args.map(String).join(' '));
            vi.spyOn(console, 'error').mockImplementation(log);
            vi.spyOn(console, 'warn').mockImplementation(log);
            try {
                await renderButton({ onClick: () => Promise.reject(error) }).click();
                await new Promise(resolve => setImmediate(resolve));
            } finally {
                vi.restoreAllMocks();
            }
        };

        it('still surfaces a bug in the handler: a TypeError is not swallowed', async () => {
            const bug = new TypeError('x is undefined');
            await clickedWith(bug);

            expect(reported.join('\n')).toContain('x is undefined');
        });
    });

    it('renders a native button (type=button by default) with its slot label', () => {
        const b = renderButton({}, 'Save changes');
        expect(b.button().getAttribute('type')).toBe('button');
        expect(b.text()).toContain('Save changes');
    });

    it('calls a click handler when enabled', async () => {
        const onClick = vi.fn();
        const b = renderButton({ onClick: onClick });
        await b.click();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('is disabled by the disabled prop', () => {
        expect(renderButton({ disabled: true }).isDisabled()).toBe(true);
    });

    it('loading disables the button, sets aria-busy, and keeps the label accessible', () => {
        const b = renderButton({ loading: true }, 'Saving');
        expect(b.isBusy()).toBe(true);
        expect(b.isDisabled()).toBe(true); // can't double-submit while loading
        expect(b.text()).toContain('Saving'); // label stays in the accessible name
    });

    it('is not busy or disabled in its default state', () => {
        const b = renderButton();
        expect(b.isBusy()).toBe(false);
        expect(b.isDisabled()).toBe(false);
    });

    describe('size="inline"', () => {
        it('renders an enabled native button with its label and handles clicks', async () => {
            const onClick = vi.fn();
            const b = renderButton({ variant: 'link', size: 'inline', onClick: onClick }, 'See what uses it');
            expect(b.button().getAttribute('type')).toBe('button');
            expect(b.text()).toBe('See what uses it');
            expect(b.isDisabled()).toBe(false);
            await b.click();
            expect(onClick).toHaveBeenCalledOnce();
        });

        it('keeps the loading affordances (aria-busy, disabled)', () => {
            const b = renderButton({ variant: 'link', size: 'inline', loading: true }, 'Discount');
            expect(b.isBusy()).toBe(true);
            expect(b.isDisabled()).toBe(true);
        });
    });

    describe('asChild', () => {
        it('hands the button to its child element: a link stays a link and still carries the label', () => {
            const utils = render(Button, {
                props: { asChild: true },
                slots: { default: () => h('a', { href: '/somewhere' }, 'Go there') },
            });
            const link = within(utils.container as HTMLElement).getByRole('link', { name: 'Go there' });

            expect(link.getAttribute('href')).toBe('/somewhere');
            expect(within(utils.container as HTMLElement).queryByRole('button')).toBeNull();
        });
    });
});
