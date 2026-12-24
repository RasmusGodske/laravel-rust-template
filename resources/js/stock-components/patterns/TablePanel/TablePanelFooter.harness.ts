import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { TablePanelFooter } from './index';
import type { PaginationLink } from '@/stock-components/patterns/Pagination';

/**
 * Test harness for the TablePanelFooter pattern. Tests query by role and text,
 * never by class strings.
 */
interface TablePanelFooterHarness extends RenderResult {
    /** The summary text node, or null when absent. */
    summary(text: string): HTMLElement | null;
    /** The pagination navigation landmark, or null when absent. */
    pagination(): HTMLElement | null;
    /** The pages `@pageAction` was handed, in order. */
    chosenPages(): number[];
    /** The summary paragraph text, or null when empty. */
    summaryText(): string | null;
}

interface TablePanelFooterOptions {
    summary?: string;
    links?: PaginationLink[];
    page?: number;
    total?: number;
    perPage?: number;
    count?: number;
    countLabel?: string;
    slotSummary?: string;
}

export function renderTablePanelFooter(options: TablePanelFooterOptions = {}): TablePanelFooterHarness {
    const { summary, links, page, total, perPage, count, countLabel, slotSummary } = options;

    const chosenPages: number[] = [];
    const utils = render(TablePanelFooter, {
        props: {
            onPage: (chosenPage: number) => void chosenPages.push(chosenPage),
            ...(summary !== undefined && { summary }),
            ...(links !== undefined && { links }),
            ...(page !== undefined && { page }),
            ...(total !== undefined && { total }),
            ...(perPage !== undefined && { perPage }),
            ...(count !== undefined && { count }),
            ...(countLabel !== undefined && { countLabel }),
        },
        ...(slotSummary !== undefined && { slots: { summary: slotSummary } }),
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        summary: (text: string) => scope().queryByText(text) as HTMLElement | null,
        summaryText: () => (utils.container as HTMLElement).querySelector('p')?.textContent?.trim() || null,
        pagination: () => scope().queryByRole('navigation', { name: 'Pagination' }) as HTMLElement | null,
        chosenPages: () => chosenPages,
    };
}
