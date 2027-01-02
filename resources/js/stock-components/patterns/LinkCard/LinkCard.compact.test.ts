import { render, screen } from '@testing-library/vue';
import { Settings } from 'lucide-vue-next';
import { describe, expect, it } from 'vitest';
import { LinkCard } from '.';

describe('LinkCard compact (a phone)', () => {
    const props = { href: '/x', icon: Settings, title: 'Sessions', description: 'Where you are signed in', count: 2 };

    it('is a row (icon, title, one line, count) and not the tall centred card', () => {
        const { container, rerender } = render(LinkCard, { props: { ...props, compact: true } });
        const link = container.querySelector('a')!;
        expect(link.className).toContain('flex items-center');
        expect(link.className).not.toContain('h-60');
        expect(screen.getByText('2')).toBeTruthy();
        return rerender({ ...props, compact: false }).then(() => {
            expect(container.querySelector('a')!.className).toContain('h-60');
        });
    });

    it('shows the whole sentence on a phone: a description is never clamped to one line', () => {
        const long = 'Where you are signed in, and which of those places you can sign out of from here';
        const { container } = render(LinkCard, { props: { ...props, description: long, compact: true } });
        const sentence = screen.getByText(long);
        expect(sentence.className).not.toContain('line-clamp');
        expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
    });
});
