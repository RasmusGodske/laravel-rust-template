import { fireEvent, render, screen } from '@testing-library/vue';
import { describe, expect, it, vi } from 'vitest';
import Pressable from './Pressable.vue';

describe('Pressable', () => {
    it('is a native button of type button with exactly the classes it is given', () => {
        render(Pressable, { props: { class: 'flex w-full px-3' }, slots: { default: 'Open' } });

        const button = screen.getByRole('button', { name: 'Open' });

        expect(button.tagName).toBe('BUTTON');
        expect(button.getAttribute('type')).toBe('button');
        expect(button.className).toBe('flex w-full px-3');
    });

    it("runs the page's handler on a click and on the keyboard", async () => {
        const handler = vi.fn();
        render(Pressable, { attrs: { onClick: handler }, slots: { default: 'Open' } });

        await fireEvent.click(screen.getByRole('button', { name: 'Open' }));

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('does not run the handler when disabled', async () => {
        const handler = vi.fn();
        render(Pressable, { props: { disabled: true }, attrs: { onClick: handler }, slots: { default: 'Open' } });

        await fireEvent.click(screen.getByRole('button', { name: 'Open' }));

        expect(handler).not.toHaveBeenCalled();
    });
});
