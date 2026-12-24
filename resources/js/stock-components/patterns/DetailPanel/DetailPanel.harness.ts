import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { DetailPanel } from './index';
import type { DetailPanelRow } from './DetailPanel.vue';

/** Test harness for DetailPanel: the facts are found by their labels. */
interface DetailPanelHarness extends RenderResult {
    hasLabel(label: string): boolean;
    valueOf(label: string): string | null;
    heading(): HTMLElement | null;
}

export function renderDetailPanel(
    rows: DetailPanelRow[],
    options: { title?: string; slotted?: Record<string, string> } = {},
): DetailPanelHarness {
    const utils = render(DetailPanel, {
        props: { rows, ...(options.title !== undefined && { title: options.title }) },
        slots: Object.fromEntries(
            Object.entries(options.slotted ?? {}).map(([key, text]) => [`value-${key}`, () => h('em', text)]),
        ),
    });
    const scope = () => within(utils.container as HTMLElement);
    return {
        ...utils,
        hasLabel: (label) => scope().queryByText(label) !== null,
        valueOf: (label) => scope().queryByText(label)?.nextElementSibling?.textContent ?? null,
        heading: () => scope().queryByRole('heading', { level: 2 }),
    };
}
