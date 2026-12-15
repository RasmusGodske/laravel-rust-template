import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { TablePanelSelectionBar } from './index';

/**
 * Test harness for the TablePanelSelectionBar pattern. Tests query by role and
 * text, never by class strings.
 */
interface TablePanelSelectionBarHarness extends RenderResult {
    /** How many times `@clearAction` was called. */
    clears(): number;
    /** The whole bar's text content (contains the "N selected" summary). */
    text(): string;
    /** The built-in "Clear selection" button. */
    clearButton(): HTMLElement;
    /** An action button rendered from the default slot, by its accessible name. */
    action(name: string): HTMLElement | null;
}

interface TablePanelSelectionBarOptions {
    count?: number;
    itemLabel?: string;
    actionLabel?: string;
}

export function renderTablePanelSelectionBar(options: TablePanelSelectionBarOptions = {}): TablePanelSelectionBarHarness {
    const { count = 3, itemLabel, actionLabel = 'Bulk edit' } = options;

    let clears = 0;
    const utils = render(TablePanelSelectionBar, {
        props: {
            count,
            onClear: () => void clears++,
            ...(itemLabel !== undefined && { itemLabel }),
        },
        slots: {
            default: () => h('button', { type: 'button' }, actionLabel),
        },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        clears: () => clears,
        text: () => utils.container.textContent ?? '',
        clearButton: () => scope().getByRole('button', { name: 'Clear selection' }),
        action: (name: string) => scope().queryByRole('button', { name }) as HTMLElement | null,
    };
}
