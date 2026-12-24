import { describe, expect, it } from 'vitest';
import { detailPanelLongValue, detailPanelRows } from './DetailPanel.fixtures';
import { renderDetailPanel } from './DetailPanel.harness';

describe('DetailPanel', () => {
    it('shows each fact as a label and its value', () => {
        const f = renderDetailPanel(detailPanelRows);
        expect(f.valueOf('Repository')).toBe('https://example.com/acme/shop');
        expect(f.valueOf('State')).toBe('Up to date');
    });

    it('leaves out a fact that has no value, so nothing shows as a blank', () => {
        expect(renderDetailPanel(detailPanelRows).hasLabel('Note')).toBe(false);
    });

    it('lets a page put its own content in a value', () => {
        const f = renderDetailPanel(detailPanelRows, { slotted: { state: 'Works' } });
        expect(f.valueOf('State')).toBe('Works');
    });

    it('names the group only when it is given a title', () => {
        expect(renderDetailPanel(detailPanelRows).heading()).toBeNull();
        expect(renderDetailPanel(detailPanelRows, { title: 'Source' }).heading()?.textContent).toBe('Source');
    });

    it('holds a very long value without a layout of its own: it wraps', () => {
        const f = renderDetailPanel([{ key: 'long', label: 'Long', value: detailPanelLongValue }]);
        expect(f.valueOf('Long')).toBe(detailPanelLongValue);
        expect(f.container.querySelector('dd')?.className).toContain('break-words');
    });
});
