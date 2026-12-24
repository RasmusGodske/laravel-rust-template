import { describe, expect, it } from 'vitest';
import { render, within } from '@testing-library/vue';
import { h } from 'vue';
import { IndexFrame } from './index';
import { indexFrameDemoCards, indexFrameHeader } from './IndexFrame.fixtures';
import { renderIndexFrame } from './IndexFrame.harness';

describe('IndexFrame', () => {
    it('names the page once, as the h1', () => {
        const f = renderIndexFrame('Contacts');
        expect(f.heading().textContent).toBe('Contacts');
        expect(f.container.querySelectorAll('h1')).toHaveLength(1);
    });

    it('shows what the page is, an icon tile and the action only when they are given', () => {
        const bare = renderIndexFrame('Contacts');
        expect(bare.hasIcon()).toBe(false);
        expect(bare.action('New contact')).toBeNull();

        const full = renderIndexFrame('Contacts', { description: indexFrameHeader.description, icon: true, actions: 'New contact' });
        expect(full.hasText(indexFrameHeader.description)).toBe(true);
        expect(full.hasIcon()).toBe(true);
        expect(full.action('New contact')).not.toBeNull();
    });

    it('holds a table panel in its body', () => {
        const f = renderIndexFrame('Contacts', { body: '3 contacts' });
        expect(f.body('3 contacts')).not.toBeNull();
    });

    it('holds other content as well, with no change to the frame: a grid of cards', () => {
        const utils = render(IndexFrame, {
            props: { title: 'Groups' },
            slots: {
                default: () => h('ul', indexFrameDemoCards.map((card) => h('li', { key: card.id }, card.title))),
            },
        });
        const view = within(utils.container as HTMLElement);
        expect(view.getAllByRole('listitem')).toHaveLength(indexFrameDemoCards.length);
        expect(view.getByRole('heading', { level: 1 }).textContent).toBe('Groups');
    });
});
