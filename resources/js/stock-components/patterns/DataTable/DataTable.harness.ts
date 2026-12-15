/**
 * Test harness for the DataTable pattern.
 *
 * The component-test analogue of a Pest page object: mounts DataTable with
 * typed Employee rows, exposes role/label-first queries and interaction helpers.
 * Tests talk to THIS, never to the DOM directly.
 *
 * Generic cast: `h(DataTable as Component, ...)` is required because the generic
 * `TRow` parameter cannot be inferred by `h()`. Runtime behavior is identical.
 */
import { render, fireEvent } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref, nextTick } from 'vue';
import type { Component, Ref } from 'vue';
import DataTable from './DataTable.vue';
import type { DataTableColumn } from './DataTable.vue';
import type { PaginationLink } from '@/stock-components/patterns/Pagination';

// ── Row type used by all tests ────────────────────────────────────────────────
export interface Employee {
    id: number;
    name: string;
    role: string;
    salary: number;
    status: string;
}

export const testEmployees: Employee[] = [
    { id: 1, name: 'Alice', role: 'Engineer', salary: 90000, status: 'active' },
    { id: 2, name: 'Bob', role: 'Designer', salary: 80000, status: 'inactive' },
    { id: 3, name: 'Carol', role: 'Manager', salary: 110000, status: 'active' },
];

export const testColumns: DataTableColumn<Employee>[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role' },
    { key: 'salary', label: 'Salary', align: 'right', sortable: true },
    { key: 'status', label: 'Status' },
];

// ── Harness types ─────────────────────────────────────────────────────────────

interface DataTableHarness extends RenderResult {
    container: HTMLElement;
    /** All <tr> elements in the <tbody> (data rows, skeleton rows, or empty row). */
    bodyRows(): HTMLElement[];
    /** Cell text for a given row index and column key. */
    cellText(rowIndex: number, colKey: string): string;
    /** The <th> element for a given column label. */
    columnHeader(label: string): HTMLElement | null;
    /** The sort button inside a column header (only for sortable columns). */
    sortButton(label: string): HTMLElement | null;
    /** The aria-sort attribute on the <th> for a given label. */
    ariaSort(label: string): string | null;
    /** Whether a "select all" checkbox is present and its state. */
    selectAllCheckbox(): HTMLElement | null;
    /** Row checkboxes (one per data row). */
    rowCheckboxes(): HTMLElement[];
    /** Expand buttons (one per data row). */
    expandButtons(): HTMLElement[];
    /** The expansion panel content element (if open). */
    expansionPanel(): HTMLElement | null;
    /** The empty state cell content. */
    emptyMessage(): string | null;
    /** Skeleton rows count. */
    skeletonRowCount(): number;
    /** Reactive ref holding the current selected keys (for v-model round-trip assertions). */
    selectedKeysRef: Ref<(string | number)[]>;
    /** Reactive ref holding the current expanded keys (for v-model round-trip assertions). */
    expandedKeysRef: Ref<(string | number)[]>;
    /** Reactive ref driving the `activeRowKey` prop — assign to simulate the page changing its active row. */
    activeRowKeyRef: Ref<string | number | null>;
    /** Data rows (excludes expansion-panel rows) carrying `aria-current="true"`. */
    currentRows(): HTMLElement[];
    /** The pagination `<nav>` element (if rendered). */
    paginationNav(): HTMLElement | null;
    /** The <tfoot> totals row element (if rendered). */
    footerRow(): HTMLElement | null;
    /** Footer (totals) cell text for a given column key. */
    footerCellText(colKey: string): string;
}

// ── Mount helpers ─────────────────────────────────────────────────────────────

interface MountOptions {
    agent?: 'on' | 'off';
    rows?: Employee[];
    columns?: DataTableColumn<Employee>[];
    selectable?: boolean;
    rowSelectable?: (row: Employee) => boolean;
    expandable?: boolean;
    sort?: { key: string; dir: 'asc' | 'desc' } | null;
    loading?: boolean;
    skeletonRows?: number;
    onSort?: (key: string, dir: 'asc' | 'desc') => unknown;
    onRowClick?: (row: Employee) => void;
    cellSlots?: Record<string, (row: Employee) => string>;
    totalSlots?: Record<string, (column: DataTableColumn<Employee>) => string>;
    expandedSlotContent?: string;
    selectedKeys?: (string | number)[];
    expandedKeys?: (string | number)[];
    pagination?: PaginationLink[] | { page: number; perPage: number; total: number };
    onUpdatePage?: (page: number) => unknown;
    activeRowKey?: string | number | null;
    selectAcrossPages?: boolean;
    allMatchingSelected?: boolean;
    someMatchingSelected?: boolean;
    selectAllBusy?: boolean;
    selectAllDisabled?: boolean;
    onSelectAllMatching?: () => void;
    onClearAllMatching?: () => void;
}

/**
 * Mount a DataTable with Employee rows. Returns the harness.
 * Uses a reactive wrapper to support v-model round-trip tests.
 */
export function mountDataTable(opts: MountOptions = {}): DataTableHarness {
    const {
        rows = testEmployees,
        columns = testColumns,
        selectable = false,
        rowSelectable,
        expandable = false,
        sort = null,
        loading = false,
        skeletonRows = 3,
        onSort,
        onRowClick,
        selectedKeys: initialSelectedKeys = [],
        expandedKeys: initialExpandedKeys = [],
        pagination,
        onUpdatePage,
        activeRowKey = null,
    } = opts;

    const selectedKeysRef = ref<(string | number)[]>([...initialSelectedKeys]);
    const expandedKeysRef = ref<(string | number)[]>([...initialExpandedKeys]);
    const activeRowKeyRef = ref<string | number | null>(activeRowKey);

    const wrapperProps: Record<string, unknown> = {
        rows,
        columns,
        selectable,
        expandable,
        sort,
        loading,
        skeletonRows,
        'onUpdate:selectedKeys': (v: (string | number)[]) => {
            selectedKeysRef.value = v;
        },
        'onUpdate:expandedKeys': (v: (string | number)[]) => {
            expandedKeysRef.value = v;
        },
    };
    if (opts.agent) wrapperProps['agent'] = opts.agent;
    if (rowSelectable) wrapperProps['rowSelectable'] = rowSelectable;
    if (onSort) wrapperProps['onSort'] = onSort;
    if (onRowClick) wrapperProps['onRowClick'] = onRowClick;
    if (pagination !== undefined) wrapperProps['pagination'] = pagination;
    if (onUpdatePage) wrapperProps['onPage'] = onUpdatePage;
    if (opts.selectAcrossPages) wrapperProps['selectAcrossPages'] = true;
    if (opts.allMatchingSelected) wrapperProps['allMatchingSelected'] = true;
    if (opts.someMatchingSelected) wrapperProps['someMatchingSelected'] = true;
    if (opts.selectAllBusy) wrapperProps['selectAllBusy'] = true;
    if (opts.selectAllDisabled) wrapperProps['selectAllDisabled'] = true;
    if (opts.onSelectAllMatching) wrapperProps['onSelectAllMatching'] = opts.onSelectAllMatching;
    if (opts.onClearAllMatching) wrapperProps['onClearAllMatching'] = opts.onClearAllMatching;

    const slotDefs: Record<string, (p: never) => unknown> = {};
    if (opts.cellSlots) {
        for (const [key, fn] of Object.entries(opts.cellSlots)) {
            slotDefs[`cell-${key}`] = ({ row }: { row: Employee; value: unknown }) => fn(row);
        }
    }
    if (opts.totalSlots) {
        for (const [key, fn] of Object.entries(opts.totalSlots)) {
            slotDefs[`total-${key}`] = ({ column }: { column: DataTableColumn<Employee> }) => fn(column);
        }
    }

    // Build the wrapper component reactively using Composition API render fn.
    const expandedSlot = opts.expandedSlotContent ? { expanded: (_p: { row: Employee }) => [opts.expandedSlotContent] } : {};

    const Wrapper = defineComponent({
        setup() {
            return () =>
                h(
                    DataTable as Component,
                    {
                        ...wrapperProps,
                        selectedKeys: selectedKeysRef.value,
                        expandedKeys: expandedKeysRef.value,
                        activeRowKey: activeRowKeyRef.value,
                    },
                    {
                        ...slotDefs,
                        ...expandedSlot,
                    },
                );
        },
    });

    const utils = render(Wrapper);

    const tbody = (): HTMLElement => (utils.container.querySelector('tbody') as HTMLElement) ?? utils.container;

    const columnHeader = (label: string): HTMLElement | null => {
        const ths = Array.from(utils.container.querySelectorAll('th'));
        return (ths.find(th => th.textContent?.includes(label)) as HTMLElement) ?? null;
    };

    return {
        ...utils,
        container: utils.container as HTMLElement,

        bodyRows: () => Array.from(tbody().querySelectorAll('tr')) as HTMLElement[],

        cellText(rowIndex: number, colKey: string): string {
            // Data rows start after control columns; find by position in row
            const dataRows = Array.from(tbody().querySelectorAll('tr')).filter(
                tr => !tr.querySelector('[aria-hidden="true"]'), // skip skeleton rows
            );
            const tr = dataRows[rowIndex];
            if (!tr) return '';
            // Find the cell corresponding to colKey by column position
            const colIndex = columns.findIndex(c => String(c.key) === colKey);
            const controlOffset = (selectable ? 1 : 0) + (expandable ? 1 : 0);
            const cells = tr.querySelectorAll('td');
            const cell = cells[controlOffset + colIndex];
            return cell?.textContent?.trim() ?? '';
        },

        columnHeader,

        sortButton(label: string): HTMLElement | null {
            const th = columnHeader(label);
            return (th?.querySelector('button[type="button"]') as HTMLElement) ?? null;
        },

        ariaSort(label: string): string | null {
            return columnHeader(label)?.getAttribute('aria-sort') ?? null;
        },

        selectAllCheckbox(): HTMLElement | null {
            return utils.container.querySelector<HTMLElement>('thead [role="checkbox"]');
        },

        rowCheckboxes(): HTMLElement[] {
            return Array.from(tbody().querySelectorAll<HTMLElement>('[role="checkbox"]'));
        },

        expandButtons(): HTMLElement[] {
            return Array.from(tbody().querySelectorAll('button[aria-expanded]')) as HTMLElement[];
        },

        expansionPanel(): HTMLElement | null {
            // The expansion row has a <div> wrapper inside its <td>
            const panels = tbody().querySelectorAll('td[colspan] > div');
            return panels.length > 0 ? (panels[0] as HTMLElement) : null;
        },

        emptyMessage(): string | null {
            const emptyCell = utils.container.querySelector('td[colspan]');
            if (!emptyCell) return null;
            const text = emptyCell.textContent?.trim();
            return text || null;
        },

        skeletonRowCount(): number {
            // Skeleton rows contain aria-hidden divs (the Skeleton primitive)
            const rows = Array.from(tbody().querySelectorAll('tr'));
            return rows.filter(tr => tr.querySelector('[aria-hidden="true"]')).length;
        },

        paginationNav(): HTMLElement | null {
            return (utils.container.querySelector('nav[aria-label]') as HTMLElement) ?? null;
        },

        footerRow(): HTMLElement | null {
            return (utils.container.querySelector('tfoot tr') as HTMLElement) ?? null;
        },

        footerCellText(colKey: string): string {
            const tfootRow = utils.container.querySelector('tfoot tr');
            if (!tfootRow) return '';
            const colIndex = columns.findIndex(c => String(c.key) === colKey);
            const controlOffset = (selectable ? 1 : 0) + (expandable ? 1 : 0);
            const cells = tfootRow.querySelectorAll('td');
            return cells[controlOffset + colIndex]?.textContent?.trim() ?? '';
        },

        currentRows(): HTMLElement[] {
            return Array.from(tbody().querySelectorAll('tr[aria-current="true"]')) as HTMLElement[];
        },

        // Expose reactive models for round-trip assertion
        get selectedKeysRef() {
            return selectedKeysRef;
        },
        get expandedKeysRef() {
            return expandedKeysRef;
        },
        get activeRowKeyRef() {
            return activeRowKeyRef;
        },
    } as unknown as DataTableHarness;
}

// ── Sample pagination links for tests ─────────────────────────────────────────

/** Multi-page links (>3 entries) — Pagination renders the nav landmark. */
const multiPageTestLinks: PaginationLink[] = [
    { url: '/items?page=2', label: '&laquo; Previous', active: false },
    { url: '/items?page=1', label: '1', active: false },
    { url: null, label: '2', active: true },
    { url: '/items?page=3', label: '3', active: false },
    { url: '/items?page=3', label: 'Next &raquo;', active: false },
];

/** Single-page links (3 entries) — Pagination self-hides. */
const singlePageTestLinks: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: null, label: '1', active: true },
    { url: null, label: 'Next &raquo;', active: false },
];

/**
 * Mount a DataTable with pagination links pre-wired.
 * `multiPage: true` → multi-page links (nav renders); `false` → single-page (nav hidden).
 */
export function mountDataTableWithPagination(opts: { multiPage: boolean }): DataTableHarness {
    return mountDataTable({
        pagination: opts.multiPage ? multiPageTestLinks : singlePageTestLinks,
    });
}

/** Convenience: click an element and wait for Vue's next tick. */
export async function click(el: HTMLElement | null): Promise<void> {
    if (!el) throw new Error('Element not found');
    await fireEvent.click(el);
    await nextTick();
}

/** Mount a DataTable in controlled pagination mode (object form of `pagination`). */
export function mountDataTableWithControlledPagination(opts: {
    agent?: 'on' | 'off';
    page: number;
    perPage: number;
    total: number;
    onUpdatePage?: (page: number) => unknown;
}): DataTableHarness {
    return mountDataTable({
        agent: opts.agent,
        pagination: { page: opts.page, perPage: opts.perPage, total: opts.total },
        onUpdatePage: opts.onUpdatePage,
    });
}

/** Whether a checkbox is ticked (the box is a button with `aria-checked`). */
export const isTicked = (checkbox: HTMLElement | null | undefined): boolean => checkbox?.getAttribute('aria-checked') === 'true';

/** Whether a checkbox shows the dash of a partial selection. */
export const isMixed = (checkbox: HTMLElement | null | undefined): boolean => checkbox?.getAttribute('aria-checked') === 'mixed';
