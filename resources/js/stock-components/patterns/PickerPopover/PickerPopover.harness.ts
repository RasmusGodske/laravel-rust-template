import { fireEvent, render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { PickerOption } from '@/stock-components/primitives/PickerOption';
import { PickerPopover } from './index';
import type { PickerPopoverResult } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the PickerPopover pattern (page-object analogue). The popover content is
 * teleported to document.body, so queries go through `screen` and the open panel is awaited.
 * The harness plays the host: it holds the `result` it hands the popover, records every `search`
 * and `pick` the popover emits, and lets a test change the result as an answer arriving.
 */
type PickerRow = { id: number; name: string };

interface PickerPopoverHarness extends RenderResult {
    /** Every search text the popover asked for, in order. */
    searches: string[];
    /** Every record it handed back, in order. */
    picks: PickerRow[];
    openPopover(): Promise<HTMLElement>;
    searchField(): HTMLInputElement;
    type(text: string): Promise<void>;
    press(key: string): Promise<void>;
    /** The host answers: replaces the result with these values on top of the current ones. */
    answer(result: Partial<PickerPopoverResult<PickerRow>>): Promise<void>;
    optionNames(): string[];
    selectedOptionNames(): string[];
    activeOptionName(): string | null;
    skeletonRowCount(): number;
    isOpen(): boolean;
    /** Waits past the search delay. */
    waitForSearchDelay(): Promise<void>;
}

interface PickerPopoverOptions {
    rows?: PickerRow[];
    total?: number;
    loading?: boolean;
    error?: string | null;
    selectedId?: number | null;
    initialSearch?: string;
    open?: boolean;
    /** The host starts loading as soon as it is asked to search, as a list query does. */
    loadsOnSearch?: boolean;
}

export function makeRows(count: number): PickerRow[] {
    return Array.from({ length: count }, (_, index) => ({ id: index + 1, name: `Customer ${index + 1}` }));
}

const SEARCH_DELAY_PLUS_MARGIN_MS = 260;

export function renderPickerPopover(options: PickerPopoverOptions = {}): PickerPopoverHarness {
    const rows = options.rows ?? makeRows(5);
    const result = ref<PickerPopoverResult<PickerRow>>({
        rows,
        total: options.total ?? rows.length,
        loading: options.loading ?? false,
        error: options.error ?? null,
    });
    const open = ref(options.open ?? false);
    const searches: string[] = [];
    const picks: PickerRow[] = [];

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        PickerPopover<PickerRow>,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            result: result.value,
                            selectedId: options.selectedId,
                            initialSearch: options.initialSearch,
                            open: open.value,
                            'onUpdate:open': (value: boolean) => {
                                open.value = value;
                            },
                            onSearch: (query: string) => {
                                searches.push(query);
                                if (options.loadsOnSearch) {
                                    result.value = { ...result.value, loading: true };
                                }
                            },
                            onPick: (row: PickerRow) => picks.push(row),
                        },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Choose'),
                            option: ({ row, option }: { row: PickerRow; option: { query: string; selected: boolean; active: boolean } }) =>
                                h(PickerOption, { name: row.name, ...option }),
                        },
                    );
            },
        }),
    );

    const options$ = () => screen.queryAllByRole('option');

    return {
        ...utils,
        searches,
        picks,
        openPopover: async () => {
            await fireEvent.click(screen.getByRole('button', { name: 'Choose' }));
            return screen.findByRole('dialog');
        },
        searchField: () => screen.getByRole('combobox', { name: 'Search by name' }) as HTMLInputElement,
        type: async text => {
            await fireEvent.update(screen.getByRole('combobox', { name: 'Search by name' }), text);
        },
        press: async key => {
            await fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search by name' }), { key });
        },
        answer: async patch => {
            result.value = { ...result.value, ...patch };
            await new Promise(resolve => setTimeout(resolve, 0));
        },
        optionNames: () => options$().map(option => option.textContent?.trim() ?? ''),
        selectedOptionNames: () =>
            options$()
                .filter(option => option.getAttribute('aria-current') === 'true')
                .map(option => option.textContent?.trim() ?? ''),
        activeOptionName: () => {
            const activeId = screen.getByRole('combobox', { name: 'Search by name' }).getAttribute('aria-activedescendant');
            return activeId === null ? null : (document.getElementById(activeId)?.textContent?.trim() ?? null);
        },
        skeletonRowCount: () => screen.queryAllByTestId('picker-popover--skeleton-row').length,
        isOpen: () => screen.queryByRole('dialog') !== null,
        waitForSearchDelay: () => new Promise(resolve => setTimeout(resolve, SEARCH_DELAY_PLUS_MARGIN_MS)),
    };
}
