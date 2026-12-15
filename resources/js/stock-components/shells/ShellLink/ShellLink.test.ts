import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h } from 'vue';
import ShellLink from './ShellLink.vue';

afterEach(() => cleanup());

const mount = (props: Record<string, unknown>) =>
    render(ShellLink, {
        props: { href: '/settings', ...props },
        slots: { default: () => h('span', 'Settings') },
        attrs: { 'aria-label': 'Settings', class: 'crumb' },
    });

describe('ShellLink', () => {
    it("draws the link it always was, carrying the caller's attributes", () => {
        const view = mount({});
        const link = view.getByRole('link', { name: 'Settings' });

        expect(link.getAttribute('href')).toBe('/settings');
        expect(link.classList.contains('crumb')).toBe(true);
    });

    it("runs the page's @click, and @click.stop keeps the click from a row around it", async () => {
        const rowClick = vi.fn();
        const onClick = vi.fn((event: MouseEvent) => event.stopPropagation());
        const view = render({
            render: () =>
                h(
                    'div',
                    { onClick: rowClick },
                    h(ShellLink, { href: '/settings', onClick }, () => 'Settings'),
                ),
        });

        await userEvent.setup().click(view.getByRole('link', { name: 'Settings' }));

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(rowClick).not.toHaveBeenCalled();
    });
});
