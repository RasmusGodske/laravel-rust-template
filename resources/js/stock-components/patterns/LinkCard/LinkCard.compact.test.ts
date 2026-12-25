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
});
