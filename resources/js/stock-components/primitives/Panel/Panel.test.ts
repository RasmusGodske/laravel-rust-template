import { describe, expect, it } from 'vitest';
import { renderPanel } from './Panel.harness';

describe('Panel', () => {
    it('renders body content inside a region landmark', () => {
        const p = renderPanel('Total sales', { slot: 'kr 1.250.000' });
        expect(p.bodyText()).toContain('kr 1.250.000');
    });

    it('is accessible as a region when given an aria-label', () => {
        // getByRole('region') throws if the element isn't found.
        expect(renderPanel('Total sales').region()).toBeTruthy();
    });

    it('renders the title caption from the title prop', () => {
        const p = renderPanel('Total sales', { title: 'Total sales', slot: 'kr 1.250.000' });
        expect(p.getByText('Total sales')).toBeTruthy();
        expect(p.bodyText()).toContain('kr 1.250.000');
    });

    it('renders no chrome when neither title nor actions are supplied', () => {
        const p = renderPanel('Plain panel', { slot: 'Body' });
        // The aria-label is not painted as a caption — only an explicit title is.
        expect(p.queryByText('Plain panel')).toBeNull();
        expect(p.bodyText()).toContain('Body');
    });

    it('renders the #title slot in place of the default caption', () => {
        const p = renderPanel('Total sales', {
            title: 'Total sales',
            titleSlot: '<span>Custom caption</span>',
        });
        expect(p.getByText('Custom caption')).toBeTruthy();
        expect(p.queryByText('Total sales')).toBeNull();
    });

    it('renders the #actions slot', () => {
        const p = renderPanel('Total sales', {
            title: 'Total sales',
            actionsSlot: '<button type="button">Edit</button>',
        });
        expect(p.button('Edit')).toBeTruthy();
    });

    it('keeps an #actions control and a body control as siblings, never nested', () => {
        const p = renderPanel('Total sales', {
            title: 'Total sales',
            actionsSlot: '<button type="button">Reorder</button>',
            slot: '<button type="button">Open</button>',
        });
        const action = p.button('Reorder');
        const body = p.button('Open');
        expect(p.contains(action, body)).toBe(false);
        expect(p.contains(body, action)).toBe(false);
    });

    it('is not clickable — Panel contributes no control of its own', () => {
        const p = renderPanel('Total sales', { title: 'Total sales', slot: 'kr 1.250.000' });
        expect(p.buttons()).toHaveLength(0);
    });

    it('renders every padding variant without error', () => {
        expect(renderPanel('None', { padding: 'none' }).region()).toBeTruthy();
        expect(renderPanel('Default', { padding: 'default' }).region()).toBeTruthy();
        expect(renderPanel('Compact', { padding: 'compact' }).region()).toBeTruthy();
    });

    it('renders a title alongside actions without dropping either', () => {
        const p = renderPanel('Total sales', {
            title: 'Total sales',
            actionsSlot: '<button type="button">Edit</button>',
            slot: 'kr 1.250.000',
        });
        expect(p.getByText('Total sales')).toBeTruthy();
        expect(p.button('Edit')).toBeTruthy();
        expect(p.bodyText()).toContain('kr 1.250.000');
    });
});
