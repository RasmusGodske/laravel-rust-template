import { describe, expect, it } from 'vitest';
import { renderSegmented } from './SegmentedControl.harness';

describe('SegmentedControl', () => {
    it('renders a labelled radiogroup with one radio per option, reflecting the model', () => {
        const s = renderSegmented('grid');
        expect(s.group().getAttribute('aria-label')).toBe('View mode');
        expect(s.checkedLabel()).toBe('Grid');
    });

    it('selects an option on click (v-model round-trip)', async () => {
        const s = renderSegmented('list');
        await s.click('Map');
        expect(s.value()).toBe('map');
        expect(s.checkedLabel()).toBe('Map');
    });

    it('moves the selection with ArrowRight', async () => {
        const s = renderSegmented('list');
        await s.pressArrowRight();
        expect(s.value()).toBe('grid');
        expect(s.checkedLabel()).toBe('Grid');
    });

    it('does not change selection when the control is disabled', async () => {
        const s = renderSegmented('list', { disabled: true });
        await s.click('Grid');
        expect(s.value()).toBe('list');
    });

    it('is a radio group that selects on click and walks with the arrows', async () => {
        const s = renderSegmented('list');

        await s.click('Map');
        expect(s.value()).toBe('map');
        await s.pressArrowRight();
        expect(s.checkedLabel()).toBe('List');
    });
});
