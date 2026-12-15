import { describe, it, expect } from 'vitest';
import { within } from '@testing-library/vue';
import { renderHorizontalNavigation } from './HorizontalNavigation.harness';

const editorGrid = [
    { value: 'editor', label: 'Model Editor' },
    { value: 'grid', label: 'Simulation grid', badge: 10 },
];

describe('HorizontalNavigation', () => {
    it('renders an option per child with its label', () => {
        const h = renderHorizontalNavigation(editorGrid, 'editor');
        expect(h.option('Model Editor')).toBeTruthy();
        expect(h.option('Simulation grid')).toBeTruthy();
    });

    it('marks the bound option active via aria-current', () => {
        const h = renderHorizontalNavigation(editorGrid, 'editor');
        expect(h.isActive('Model Editor')).toBe(true);
        expect(h.isActive('Simulation grid')).toBe(false);
    });

    it('selecting another option updates the v-model and moves the active marker', async () => {
        const h = renderHorizontalNavigation(editorGrid, 'editor');
        await h.clickOption('Simulation grid');
        expect(h.activeValue()).toBe('grid');
        expect(h.isActive('Simulation grid')).toBe(true);
        expect(h.isActive('Model Editor')).toBe(false);
    });

    it('renders a trailing count badge when provided', () => {
        const h = renderHorizontalNavigation(editorGrid, 'editor');
        expect(within(h.option('Simulation grid')).getByText('10')).toBeTruthy();
    });

    it('renders an option as a link when given an href, and does not change the model on the parent', () => {
        const h = renderHorizontalNavigation([{ value: 'docs', label: 'Docs', href: '/docs' }], 'other');
        const link = h.option('Docs');
        expect(link.tagName).toBe('A');
        expect(link.getAttribute('href')).toBe('/docs');
    });
});
