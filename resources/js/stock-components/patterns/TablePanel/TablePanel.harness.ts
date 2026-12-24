import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { TablePanel } from './index';

/**
 * Test harness for the TablePanel pattern. Tests query by role and text, never
 * by class strings. The body is a marker element so tests can assert the
 * full-bleed slot rendered.
 */
interface TablePanelHarness extends RenderResult {
    /** The body marker text, or null when absent. */
    body(): HTMLElement | null;
    /** The toolbar text, or null when absent. */
    toolbar(text: string): HTMLElement | null;
    /** The selection-row text, or null when absent. */
    selection(text: string): HTMLElement | null;
    /** The footer text, or null when absent. */
    footer(text: string): HTMLElement | null;
}

interface TablePanelOptions {
    toolbar?: string;
    selection?: string;
    footer?: string;
}

export function renderTablePanel(options: TablePanelOptions = {}): TablePanelHarness {
    const { toolbar, selection, footer } = options;

    const utils = render(TablePanel, {
        props: { uxDecision: 'collection-display.can-grow' },
        slots: {
            default: () => h('div', { 'data-testid': 'panel-body' }, 'BODY'),
            ...(toolbar !== undefined && { toolbar: () => h('span', toolbar) }),
            ...(selection !== undefined && { selection: () => h('span', selection) }),
            ...(footer !== undefined && { footer: () => h('span', footer) }),
        },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        body: () => utils.container.querySelector('[data-testid="panel-body"]') as HTMLElement | null,
        toolbar: (text: string) => scope().queryByText(text) as HTMLElement | null,
        selection: (text: string) => scope().queryByText(text) as HTMLElement | null,
        footer: (text: string) => scope().queryByText(text) as HTMLElement | null,
    };
}
