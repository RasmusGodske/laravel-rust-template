/**
 * Test harness for the TransferList pattern.
 *
 * The component-test analogue of a Pest page object. It mounts TransferList inside a small host that
 * plays the page: it owns the v-model and answers each panel's query events from an in-memory
 * "server", either at once or when the test releases the response (to test what the person sees
 * while a response is still in flight). Tests talk to THIS, never to the DOM directly.
 */
import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import type { Component } from 'vue';
import TransferList from './TransferList.vue';
import type { DataTableColumn } from '@/stock-components/patterns/DataTable';
import type {
    TransferListAddMatchingEvent,
    TransferListDirectoryQuery,
    TransferListRemoveMatchingEvent,
    TransferListResult,
    TransferListSelectedQuery,
    TransferListSide,
} from './transferListLogic';

interface Person {
    id: number;
    name: string;
    role: number;
}

interface PersonFilters {
    roles: number[];
}

export function makePeople(count: number): Person[] {
    return Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        name: `Person ${String(i + 1).padStart(2, '0')}`,
        role: i % 2,
    }));
}

const columns: DataTableColumn<Person>[] = [{ key: 'name', label: 'Name' }];

function emptyResult(overrides: Partial<TransferListResult<Person>> = {}): TransferListResult<Person> {
    return { rows: [], total: 0, scopeTotal: 0, loading: false, error: null, ...overrides };
}

type Query = TransferListDirectoryQuery<PersonFilters> | TransferListSelectedQuery<PersonFilters>;

function matches(person: Person, query: Query): boolean {
    const search = (query.search ?? '').toLowerCase();
    const roles = query.roles ?? [];
    return person.name.toLowerCase().includes(search) && (roles.length === 0 || roles.includes(person.role));
}

function byName(a: Person, b: Person): number {
    return a.name.localeCompare(b.name);
}

/** The in-memory "server": what the real endpoint would answer for each panel's query. */
function serveDirectory(all: Person[], query: TransferListDirectoryQuery<PersonFilters>): TransferListResult<Person> {
    const inScope = all.filter(person => !query.excludeIds.includes(person.id));
    const matching = inScope.filter(person => matches(person, query)).sort(byName);
    const start = (query.page - 1) * query.perPage;
    return emptyResult({ rows: matching.slice(start, start + query.perPage), total: matching.length, scopeTotal: inScope.length });
}

function serveSelected(all: Person[], query: TransferListSelectedQuery<PersonFilters>): TransferListResult<Person> {
    const inScope = all.filter(person => query.ids.includes(person.id));
    const matching = inScope.filter(person => matches(person, query));
    const pinned = matching.filter(person => query.pinIds.includes(person.id)).sort(byName);
    const rest = matching.filter(person => !query.pinIds.includes(person.id)).sort(byName);
    const start = (query.page - 1) * query.perPage;
    return emptyResult({ rows: [...pinned, ...rest].slice(start, start + query.perPage), total: matching.length, scopeTotal: inScope.length });
}

interface MountOptions {
    all?: Person[];
    value?: number[];
    baseline?: number[];
    pageSize?: number;
    busy?: boolean;
    agent?: 'on' | 'off';
    isSelectable?: (person: Person) => boolean;
    /** Hold each panel's latest response until `respond()` — the page-is-waiting state. */
    deferResponses?: boolean;
    /** Skip the "server": the test feeds results through `setResult`. */
    manualResults?: boolean;
    initialDirectory?: TransferListResult<Person>;
    initialSelected?: TransferListResult<Person>;
    queryResults?: unknown;
    /** The ids the page resolves for "Add matching", which it then adds to the value, as a connected list does. */
    resolvedMatchingIds?: number[];
    copy?: Record<string, string>;
}

interface TransferListHarness extends RenderResult {
    value(): number[];
    setValue(next: number[]): Promise<void>;
    setBusy(busy: boolean): Promise<void>;
    /** What the last filter change from the `#filters` slot answered with (the panel's query results). */
    lastFilterAnswer(): unknown;
    /** Query events a panel has emitted so far, in order. */
    queries(side: TransferListSide): (TransferListDirectoryQuery<PersonFilters> | TransferListSelectedQuery<PersonFilters>)[];
    addMatchingEvents(): TransferListAddMatchingEvent<PersonFilters>[];
    removeMatchingEvents(): TransferListRemoveMatchingEvent<PersonFilters>[];
    /** Release the held responses (latest per panel wins, as the query composable drops overtaken ones). */
    respond(): Promise<void>;
    /** Feed a panel a result directly, e.g. a stale one. */
    setResult(side: TransferListSide, result: TransferListResult<Person>): Promise<void>;
    names(side: TransferListSide): string[];
    countText(side: TransferListSide): string;
    footerText(side: TransferListSide): string | null;
    add(name: string): Promise<void>;
    remove(name: string): Promise<void>;
    addButton(name: string): HTMLElement | null;
    hasCheckbox(side: TransferListSide, name: string): boolean;
    tick(side: TransferListSide, name: string): Promise<void>;
    tickAllVisible(side: TransferListSide): Promise<void>;
    tickedNames(side: TransferListSide): string[];
    selectionBar(side: TransferListSide): HTMLElement | null;
    selectionAction(side: TransferListSide): HTMLElement | null;
    clickSelectionAction(side: TransferListSide): Promise<void>;
    clearSelection(side: TransferListSide): Promise<void>;
    bulkButton(side: TransferListSide): HTMLButtonElement | null;
    clickBulk(side: TransferListSide): Promise<void>;
    nextPage(side: TransferListSide): Promise<void>;
    previousPage(side: TransferListSide): Promise<void>;
    search(side: TransferListSide, text: string): Promise<void>;
    /** Click the host's filter control for a panel (sets roles to [1]). */
    applyRoleFilter(side: TransferListSide): Promise<void>;
    newBadgeNames(): string[];
    removedHeading(): string | null;
    removedNames(): string[];
    removedOverflow(): string | null;
    undo(name: string): Promise<void>;
    undoAll(): Promise<void>;
    isDimmed(side: TransferListSide): boolean;
    skeletonRowCount(side: TransferListSide): number;
    /** The empty state's text (title and description), or null when the panel has rows. */
    emptyText(side: TransferListSide): string | null;
    tryAgain(side: TransferListSide): Promise<void>;
    hasError(side: TransferListSide): boolean;
}

export async function renderTransferList(options: MountOptions = {}): Promise<TransferListHarness> {
    const all = options.all ?? makePeople(20);
    const value = ref<number[]>(options.value ?? []);
    const busy = ref(options.busy ?? false);
    const directory = ref<TransferListResult<Person>>(options.initialDirectory ?? emptyResult());
    const selected = ref<TransferListResult<Person>>(options.initialSelected ?? emptyResult());
    const queries = { directory: [] as Query[], selected: [] as Query[] };
    const addMatching: TransferListAddMatchingEvent<PersonFilters>[] = [];
    const removeMatching: TransferListRemoveMatchingEvent<PersonFilters>[] = [];
    const pending: Partial<Record<TransferListSide, TransferListResult<Person>>> = {};
    let lastFilterAnswer: unknown;

    function answer(side: TransferListSide, result: TransferListResult<Person>): void {
        const target = side === 'directory' ? directory : selected;
        if (options.deferResponses) {
            pending[side] = result;
            target.value = { ...target.value, loading: true };
        } else {
            target.value = result;
        }
    }

    const Host = defineComponent({
        setup() {
            return () =>
                h(
                    TransferList as Component,
                    {
                        modelValue: value.value,
                        'onUpdate:modelValue': (next: number[]) => {
                            value.value = next;
                        },
                        agent: options.agent ?? 'off',
                        baseline: options.baseline,
                        directory: directory.value,
                        selected: selected.value,
                        busy: busy.value,
                        columns,
                        pageSize: options.pageSize ?? 8,
                        noun: { one: 'person', many: 'people' },
                        isSelectable: options.isSelectable,
                        copy: options.copy,
                        onDirectoryQuery: (event: TransferListDirectoryQuery<PersonFilters>) => {
                            queries.directory.push(event);
                            if (!options.manualResults) answer('directory', serveDirectory(all, event));

                            return options.queryResults;
                        },
                        onSelectedQuery: (event: TransferListSelectedQuery<PersonFilters>) => {
                            queries.selected.push(event);
                            if (!options.manualResults) answer('selected', serveSelected(all, event));

                            return options.queryResults;
                        },
                        onAddMatching: async (event: TransferListAddMatchingEvent<PersonFilters>) => {
                            addMatching.push(event);
                            if (options.resolvedMatchingIds)
                                value.value = [...value.value, ...options.resolvedMatchingIds.filter(id => !value.value.includes(id))];
                        },
                        onRemoveMatching: (event: TransferListRemoveMatchingEvent<PersonFilters>) => removeMatching.push(event),
                    },
                    {
                        'cell-name': ({ row }: { row: Person }) => h('span', { 'data-testid': 'person-name' }, row.name),
                        filters: ({ side, update }: { side: TransferListSide; update: (next: Partial<PersonFilters>) => unknown }) =>
                            h('button', { type: 'button', onClick: () => (lastFilterAnswer = update({ roles: [1] })) }, `${side} role filter`),
                    },
                );
        },
    });

    const utils = render(Host);
    const root = () => within(utils.container as HTMLElement);
    const panel = (side: TransferListSide) => within(root().getByTestId(`transfer-list--${side}`));
    const rowOf = (side: TransferListSide, name: string) => {
        const cell = panel(side)
            .getAllByTestId('person-name')
            .find(el => el.textContent === name);
        if (!cell) throw new Error(`No "${name}" row in ${side}`);
        return within(cell.closest('tr') as HTMLElement);
    };
    const settle = async () => {
        await nextTick();
        await nextTick();
    };
    // The panels ask for their first page on mount; let the answers render.
    await settle();

    return {
        ...utils,
        lastFilterAnswer: () => lastFilterAnswer,
        value: () => value.value,
        setValue: async next => {
            value.value = next;
            await settle();
        },
        setBusy: async next => {
            busy.value = next;
            await settle();
        },
        queries: side => queries[side],
        addMatchingEvents: () => addMatching,
        removeMatchingEvents: () => removeMatching,
        respond: async () => {
            for (const side of ['directory', 'selected'] as const) {
                const result = pending[side];
                if (result) {
                    (side === 'directory' ? directory : selected).value = result;
                    delete pending[side];
                }
            }
            await settle();
        },
        setResult: async (side, result) => {
            (side === 'directory' ? directory : selected).value = result;
            await settle();
        },
        names: side =>
            panel(side)
                .queryAllByTestId('person-name')
                .map(el => el.textContent ?? ''),
        countText: side => panel(side).getByTestId(`transfer-list--${side}--count`).textContent ?? '',
        footerText: side => panel(side).queryByTestId(`transfer-list--${side}--range`)?.textContent ?? null,
        add: async name => {
            await fireEvent.click(rowOf('directory', name).getByRole('button', { name: `Add ${name}` }));
        },
        remove: async name => {
            await fireEvent.click(rowOf('selected', name).getByRole('button', { name: `Remove ${name}` }));
        },
        hasCheckbox: (side, name) => rowOf(side, name).queryByRole('checkbox') !== null,
        addButton: name => panel('directory').queryByRole('button', { name: `Add ${name}` }),
        tick: async (side, name) => {
            await fireEvent.click(rowOf(side, name).getByRole('checkbox'));
        },
        tickAllVisible: async side => {
            await fireEvent.click(panel(side).getByRole('checkbox', { name: 'Select all rows' }));
        },
        tickedNames: side =>
            panel(side)
                .queryAllByTestId('person-name')
                .filter(el => (el.closest('tr') as HTMLElement).querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked === true)
                .map(el => el.textContent ?? ''),
        selectionBar: side => panel(side).queryByTestId(`transfer-list--${side}--selection`),
        selectionAction: side => panel(side).queryByTestId(`transfer-list--${side}--selection-action`),
        clickSelectionAction: async side => {
            await fireEvent.click(panel(side).getByTestId(`transfer-list--${side}--selection-action`));
        },
        clearSelection: async side => {
            await fireEvent.click(panel(side).getByRole('button', { name: 'Clear selection' }));
        },
        bulkButton: side => panel(side).queryByTestId(`transfer-list--${side}--bulk`) as HTMLButtonElement | null,
        clickBulk: async side => {
            await fireEvent.click(panel(side).getByTestId(`transfer-list--${side}--bulk`));
        },
        nextPage: async side => {
            await fireEvent.click(panel(side).getByRole('button', { name: 'Next page' }));
        },
        previousPage: async side => {
            await fireEvent.click(panel(side).getByRole('button', { name: 'Previous page' }));
        },
        search: async (side, text) => {
            await fireEvent.update(panel(side).getByRole('textbox', { name: 'Search' }), text);
            // FilterBar debounces the search by ~200 ms; wait it out for real.
            await new Promise(resolve => setTimeout(resolve, 260));
        },
        applyRoleFilter: async side => {
            await fireEvent.click(panel(side).getByRole('button', { name: `${side} role filter` }));
        },
        newBadgeNames: () =>
            panel('selected')
                .queryAllByTestId('transfer-list--new')
                .map(badge => (badge.closest('tr') as HTMLElement).querySelector('[data-testid="person-name"]')?.textContent ?? ''),
        removedHeading: () => root().queryByTestId('transfer-list--removed-heading')?.textContent?.trim() ?? null,
        removedNames: () =>
            root()
                .queryAllByTestId('transfer-list--removed-name')
                .map(el => el.textContent ?? ''),
        removedOverflow: () => root().queryByTestId('transfer-list--removed-overflow')?.textContent?.trim() ?? null,
        undo: async name => {
            await fireEvent.click(root().getByRole('button', { name: `Undo ${name}` }));
        },
        undoAll: async () => {
            await fireEvent.click(root().getByRole('button', { name: 'Undo all' }));
        },
        isDimmed: side => panel(side).getByTestId(`transfer-list--${side}--body`).getAttribute('data-dimmed') === 'true',
        skeletonRowCount: side => panel(side).queryAllByRole('row').length - 1,
        emptyText: side => panel(side).queryByTestId(`transfer-list--${side}--empty`)?.textContent?.trim() ?? null,
        tryAgain: async side => {
            await fireEvent.click(panel(side).getByRole('button', { name: 'Try again' }));
        },
        hasError: side => panel(side).queryByText(/Couldn't load/) !== null,
    };
}
