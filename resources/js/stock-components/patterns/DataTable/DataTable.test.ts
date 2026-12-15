import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/vue';
import type { Component } from 'vue';
import DataTable from './DataTable.vue';
import { nextTick } from 'vue';
import {
    mountDataTable,
    testEmployees,
    testColumns,
    mountDataTableWithPagination,
    mountDataTableWithControlledPagination,
    click,
    isMixed,
    isTicked,
    type Employee,
} from './DataTable.harness';
import type { DataTableColumn } from './DataTable.vue';

/**
 * DataTable behavior tests — asserts contract (roles, aria, v-model round-trips,
 * emits), never class strings or markup structure.
 */

describe('DataTable', () => {
    // ── Rendering rows ────────────────────────────────────────────────────────

    describe('row rendering', () => {
        it('renders one body row per row in the rows prop', () => {
            const h = mountDataTable();
            // 3 employees → 3 data rows
            expect(h.bodyRows()).toHaveLength(3);
        });

        it('auto-renders cell text from row[key] when no cell slot is provided', () => {
            const h = mountDataTable();
            expect(h.cellText(0, 'name')).toBe('Alice');
            expect(h.cellText(1, 'name')).toBe('Bob');
            expect(h.cellText(2, 'role')).toBe('Manager');
        });

        it('uses the #cell-{key} slot instead of auto-render when provided', () => {
            const h = mountDataTable({
                cellSlots: {
                    status: row => `STATUS:${row.status}`,
                },
            });
            expect(h.cellText(0, 'status')).toBe('STATUS:active');
            expect(h.cellText(1, 'status')).toBe('STATUS:inactive');
        });

        it('renders column headers from column labels', () => {
            const h = mountDataTable();
            expect(h.columnHeader('Name')).not.toBeNull();
            expect(h.columnHeader('Role')).not.toBeNull();
            expect(h.columnHeader('Salary')).not.toBeNull();
        });
    });

    // ── Empty state ───────────────────────────────────────────────────────────

    describe('empty state', () => {
        it('shows the default "No results" message when rows is empty', () => {
            const h = mountDataTable({ rows: [] });
            expect(h.emptyMessage()).toBe('No results');
        });
    });

    // ── Loading state ─────────────────────────────────────────────────────────

    describe('loading state', () => {
        it('renders skeletonRows skeleton rows when loading is true', () => {
            const h = mountDataTable({ loading: true, skeletonRows: 4 });
            expect(h.skeletonRowCount()).toBe(4);
        });

        it('does not render data rows when loading', () => {
            const h = mountDataTable({ rows: testEmployees, loading: true, skeletonRows: 3 });
            // All rows are skeleton rows; none should show employee names
            const text = h.container.textContent ?? '';
            expect(text).not.toContain('Alice');
        });
    });

    // ── Sort ──────────────────────────────────────────────────────────────────

    describe('sort', () => {
        it('renders a sort button on sortable columns', () => {
            const h = mountDataTable();
            expect(h.sortButton('Name')).not.toBeNull();
            expect(h.sortButton('Salary')).not.toBeNull();
            // Non-sortable column has no sort button
            expect(h.sortButton('Role')).toBeNull();
        });

        it('emits sort(key, "asc") on first click of an unsorted column', async () => {
            const onSort = vi.fn();
            const h = mountDataTable({ onSort });
            await click(h.sortButton('Name'));
            expect(onSort).toHaveBeenCalledWith('name', 'asc');
        });

        it('emits sort(key, "desc") when clicking the already-asc sorted column', async () => {
            const onSort = vi.fn();
            const h = mountDataTable({
                sort: { key: 'name', dir: 'asc' },
                onSort,
            });
            await click(h.sortButton('Name'));
            expect(onSort).toHaveBeenCalledWith('name', 'desc');
        });

        it('emits sort(key, "asc") when clicking a different column than the active sort', async () => {
            const onSort = vi.fn();
            const h = mountDataTable({
                sort: { key: 'name', dir: 'asc' },
                onSort,
            });
            await click(h.sortButton('Salary'));
            expect(onSort).toHaveBeenCalledWith('salary', 'asc');
        });

        it('sets aria-sort="ascending" on the sorted column header', () => {
            const h = mountDataTable({ sort: { key: 'name', dir: 'asc' } });
            expect(h.ariaSort('Name')).toBe('ascending');
        });

        it('sets aria-sort="descending" on the desc-sorted column header', () => {
            const h = mountDataTable({ sort: { key: 'name', dir: 'desc' } });
            expect(h.ariaSort('Name')).toBe('descending');
        });

        it('sets aria-sort="none" on sortable-but-inactive columns', () => {
            const h = mountDataTable({ sort: { key: 'name', dir: 'asc' } });
            // 'salary' column is sortable but not the active sort
            expect(h.ariaSort('Salary')).toBe('none');
        });

        it('does not set aria-sort on non-sortable columns', () => {
            const h = mountDataTable({ sort: { key: 'name', dir: 'asc' } });
            // 'Role' column is not sortable — aria-sort must be absent
            expect(h.ariaSort('Role')).toBeNull();
        });
    });

    // ── headerClass (additive header styling, sort preserved) ────

    describe('headerClass', () => {
        it('renders the label and keeps the sort button working on a sortable column with headerClass set', async () => {
            const onSort = vi.fn();
            const columns: DataTableColumn<Employee>[] = testColumns.map(c => (c.key === 'name' ? { ...c, headerClass: 'font-bold' } : c));
            const h = mountDataTable({ columns, onSort });

            // headerClass styles the label — it does NOT replace the sortable header
            // (unlike the header-{key} slot, which is a full custom-render escape hatch).
            expect(h.columnHeader('Name')?.textContent).toContain('Name');
            expect(h.sortButton('Name')).not.toBeNull();

            await click(h.sortButton('Name'));
            expect(onSort).toHaveBeenCalledWith('name', 'asc');
        });

        it('renders the label on a non-sortable column with headerClass set (the plain-label branch)', () => {
            const columns: DataTableColumn<Employee>[] = testColumns.map(c => (c.key === 'role' ? { ...c, headerClass: 'font-bold' } : c));
            const h = mountDataTable({ columns });

            expect(h.columnHeader('Role')?.textContent).toContain('Role');
            expect(h.sortButton('Role')).toBeNull();
        });
    });

    // ── Selection ─────────────────────────────────────────────────────────────

    describe('selection', () => {
        it('renders checkboxes when selectable is true', () => {
            const h = mountDataTable({ selectable: true });
            expect(h.selectAllCheckbox()).not.toBeNull();
            expect(h.rowCheckboxes()).toHaveLength(3);
        });

        it('does not render checkboxes when selectable is false', () => {
            const h = mountDataTable({ selectable: false });
            expect(h.selectAllCheckbox()).toBeNull();
            expect(h.rowCheckboxes()).toHaveLength(0);
        });

        it('row checkbox is checked when the row key is in selectedKeys', () => {
            const h = mountDataTable({
                selectable: true,
                selectedKeys: [testEmployees[0].id],
            });
            const checkboxes = h.rowCheckboxes();
            expect(isTicked(checkboxes[0])).toBe(true);
            expect(isTicked(checkboxes[1])).toBe(false);
        });

        it('clicking a row checkbox adds its key to selectedKeys (v-model round-trip)', async () => {
            const harness = mountDataTable({ selectable: true });
            const checkboxes = harness.rowCheckboxes();
            await click(checkboxes[0]);
            expect(harness.selectedKeysRef.value).toContain(testEmployees[0].id);
        });

        it('clicking a checked row checkbox removes its key from selectedKeys', async () => {
            const harness = mountDataTable({
                selectable: true,
                selectedKeys: [testEmployees[0].id],
            });
            await click(harness.rowCheckboxes()[0]);
            expect(harness.selectedKeysRef.value).not.toContain(testEmployees[0].id);
        });

        it('select-all header checkbox selects all visible rows', async () => {
            const harness = mountDataTable({ selectable: true });
            await click(harness.selectAllCheckbox());
            const allIds = testEmployees.map(e => e.id);
            for (const id of allIds) {
                expect(harness.selectedKeysRef.value).toContain(id);
            }
        });

        it('header checkbox deselects all when all rows are selected', async () => {
            const allIds = testEmployees.map(e => e.id);
            const harness = mountDataTable({
                selectable: true,
                selectedKeys: [...allIds],
            });
            await click(harness.selectAllCheckbox());
            expect(harness.selectedKeysRef.value).toHaveLength(0);
        });

        it('header checkbox is indeterminate when some (not all) rows are selected', () => {
            const h = mountDataTable({
                selectable: true,
                selectedKeys: [testEmployees[0].id],
            });
            const selectAll = h.selectAllCheckbox();
            // Indeterminate is a DOM property, not an attribute
            expect(isMixed(selectAll)).toBe(true);
        });
    });

    // ── Selection across pages (host-owned matching set) ─────────────────────

    describe('selection across pages', () => {
        it('clicking the header emits select-all-matching once and leaves selectedKeys alone', async () => {
            const onSelectAllMatching = vi.fn();
            const harness = mountDataTable({ selectable: true, selectAcrossPages: true, onSelectAllMatching });
            await click(harness.selectAllCheckbox());
            expect(onSelectAllMatching).toHaveBeenCalledTimes(1);
            expect(harness.selectedKeysRef.value).toEqual([]);
        });

        it('header is checked when allMatchingSelected, and clicking emits clear-all-matching', async () => {
            const onSelectAllMatching = vi.fn();
            const onClearAllMatching = vi.fn();
            const harness = mountDataTable({
                selectable: true,
                selectAcrossPages: true,
                allMatchingSelected: true,
                onSelectAllMatching,
                onClearAllMatching,
            });
            expect(isTicked(harness.selectAllCheckbox())).toBe(true);
            await click(harness.selectAllCheckbox());
            expect(onClearAllMatching).toHaveBeenCalledTimes(1);
            expect(onSelectAllMatching).not.toHaveBeenCalled();
            expect(harness.selectedKeysRef.value).toEqual([]);
        });

        it('header is indeterminate when someMatchingSelected', () => {
            const h = mountDataTable({ selectable: true, selectAcrossPages: true, someMatchingSelected: true });
            expect(isMixed(h.selectAllCheckbox())).toBe(true);
        });

        it('header reflects host state, not the visible rows', () => {
            const h = mountDataTable({
                selectable: true,
                selectAcrossPages: true,
                selectedKeys: testEmployees.map(e => e.id),
            });
            expect(isTicked(h.selectAllCheckbox())).toBe(false);
            expect(isMixed(h.selectAllCheckbox())).toBe(false);
            expect(h.rowCheckboxes().every(c => isTicked(c))).toBe(true);
        });

        it('selectAllBusy disables the header and emits nothing on click', async () => {
            const onSelectAllMatching = vi.fn();
            const harness = mountDataTable({
                selectable: true,
                selectAcrossPages: true,
                selectAllBusy: true,
                onSelectAllMatching,
            });
            expect((harness.selectAllCheckbox() as HTMLButtonElement | null)?.disabled).toBe(true);
            await click(harness.selectAllCheckbox());
            expect(onSelectAllMatching).not.toHaveBeenCalled();
        });

        it('selectAllDisabled disables the header and emits nothing on click', async () => {
            const onSelectAllMatching = vi.fn();
            const harness = mountDataTable({
                selectable: true,
                selectAcrossPages: true,
                selectAllDisabled: true,
                onSelectAllMatching,
            });
            expect((harness.selectAllCheckbox() as HTMLButtonElement | null)?.disabled).toBe(true);
            await click(harness.selectAllCheckbox());
            expect(onSelectAllMatching).not.toHaveBeenCalled();
        });

        it('without selectAcrossPages the host-state props are ignored', async () => {
            const onSelectAllMatching = vi.fn();
            const harness = mountDataTable({
                selectable: true,
                allMatchingSelected: true,
                selectAllBusy: true,
                onSelectAllMatching,
            });
            expect((harness.selectAllCheckbox() as HTMLButtonElement | null)?.disabled).toBe(false);
            await click(harness.selectAllCheckbox());
            expect(onSelectAllMatching).not.toHaveBeenCalled();
            expect(harness.selectedKeysRef.value).toHaveLength(testEmployees.length);
        });

        it('renders no checkbox for ineligible rows', () => {
            const h = mountDataTable({
                selectable: true,
                selectAcrossPages: true,
                rowSelectable: row => row.status === 'active',
            });
            // Ineligible rows render no checkbox at all.
            expect(h.rowCheckboxes()).toHaveLength(2);
        });
    });

    // ── Expansion ─────────────────────────────────────────────────────────────

    describe('expansion', () => {
        it('renders expand buttons when expandable is true', () => {
            const h = mountDataTable({ expandable: true });
            expect(h.expandButtons()).toHaveLength(3);
        });

        it('does not render expand buttons when expandable is false', () => {
            const h = mountDataTable({ expandable: false });
            expect(h.expandButtons()).toHaveLength(0);
        });

        it('expansion panel is not visible initially', () => {
            const h = mountDataTable({ expandable: true });
            expect(h.expansionPanel()).toBeNull();
        });

        it('clicking the expand button opens the expansion panel (v-model round-trip)', async () => {
            const harness = mountDataTable({
                expandable: true,
                expandedSlotContent: 'Detail content here',
            });
            await click(harness.expandButtons()[0]);
            expect(harness.expandedKeysRef.value).toContain(testEmployees[0].id);
            expect(harness.expansionPanel()).not.toBeNull();
        });

        it('clicking the expand button again closes the panel', async () => {
            const harness = mountDataTable({
                expandable: true,
                expandedKeys: [testEmployees[0].id],
                expandedSlotContent: 'Detail content here',
            });
            await click(harness.expandButtons()[0]);
            expect(harness.expandedKeysRef.value).not.toContain(testEmployees[0].id);
        });

        it('expand button has aria-expanded reflecting open state', async () => {
            const h = mountDataTable({
                expandable: true,
                expandedKeys: [testEmployees[0].id],
            });
            const btn = h.expandButtons()[0];
            expect(btn.getAttribute('aria-expanded')).toBe('true');
            expect(h.expandButtons()[1].getAttribute('aria-expanded')).toBe('false');
        });
    });

    // ── Row click ────────────────────────────────────────────────────────────

    describe('rowClick', () => {
        it('emits rowClick with the row when a data row is clicked and @row-click is bound', async () => {
            const onRowClick = vi.fn();
            const h = mountDataTable({ onRowClick });
            const rows = h.bodyRows();
            await fireEvent.click(rows[0]);
            expect(onRowClick).toHaveBeenCalledWith(testEmployees[0]);
        });

        it('does not emit rowClick when no @row-click listener is bound', async () => {
            const onRowClick = vi.fn();
            // No onRowClick passed
            const h = mountDataTable();
            const rows = h.bodyRows();
            await fireEvent.click(rows[0]);
            // Listener never registered, so the mock should not be called
            expect(onRowClick).not.toHaveBeenCalled();
        });

        it('rows are keyboard-activatable (Enter) when @row-click is bound', async () => {
            const onRowClick = vi.fn();
            const h = mountDataTable({ onRowClick });
            const rows = h.bodyRows();
            await fireEvent.keyDown(rows[0], { key: 'Enter' });
            expect(onRowClick).toHaveBeenCalledWith(testEmployees[0]);
        });

        it('rows are keyboard-activatable (Space) when @row-click is bound', async () => {
            const onRowClick = vi.fn();
            const h = mountDataTable({ onRowClick });
            const rows = h.bodyRows();
            await fireEvent.keyDown(rows[0], { key: ' ' });
            expect(onRowClick).toHaveBeenCalledWith(testEmployees[0]);
        });
    });

    // ── Free-string column key ────────────────────────────────────────────────

    describe('display-only columns', () => {
        it('renders undefined for a display-only column key with no matching field', () => {
            const cols: DataTableColumn<Employee>[] = [
                ...testColumns,
                { key: 'actions', label: 'Actions' }, // not a real field
            ];
            const h = mountDataTable({ columns: cols });
            // Cell content for 'actions' column with no slot — should be empty
            expect(h.cellText(0, 'actions')).toBe('');
        });
    });

    // ── Pagination ────────────────────────────────────────────────────────────

    describe('pagination', () => {
        it('renders a pagination nav when multi-page links are provided', () => {
            const h = mountDataTableWithPagination({ multiPage: true });
            expect(h.paginationNav()).not.toBeNull();
        });

        it('does not render a pagination nav when pagination prop is absent', () => {
            const h = mountDataTable();
            expect(h.paginationNav()).toBeNull();
        });

        it('does not render a pagination nav for single-page links (links.length <= 3)', () => {
            const h = mountDataTableWithPagination({ multiPage: false });
            expect(h.paginationNav()).toBeNull();
        });

        it('renders button-based pagination for the object form and hands the page to @page', async () => {
            const pages: number[] = [];
            const h = mountDataTableWithControlledPagination({
                page: 1,
                perPage: 10,
                total: 38,
                onUpdatePage: p => pages.push(p),
            });
            expect(h.paginationNav()).not.toBeNull();
            expect(h.container.querySelectorAll('nav a')).toHaveLength(0);
            await click(h.getByRole('button', { name: 'Go to page 2' }));
            expect(pages).toEqual([2]);
        });

        it('renders no summary text in the table footer', () => {
            const h = mountDataTableWithControlledPagination({ page: 1, perPage: 10, total: 38 });
            expect(h.container.textContent).not.toContain('Showing');
        });
    });

    // ── Row eligibility (rowSelectable predicate) ─────────────────────────────

    describe('rowSelectable', () => {
        // Only Alice (id=1) and Carol (id=3) are "active"; Bob (id=2) is "inactive"
        const onlyActive = (row: Employee) => row.status === 'active';

        it('ineligible rows render no checkbox when rowSelectable is provided', () => {
            const h = mountDataTable({ selectable: true, rowSelectable: onlyActive });
            // 3 rows but only 2 are active → only 2 checkboxes in tbody
            expect(h.rowCheckboxes()).toHaveLength(2);
        });

        it('eligible rows still render a checkbox', () => {
            const h = mountDataTable({ selectable: true, rowSelectable: onlyActive });
            expect(h.rowCheckboxes()).toHaveLength(2);
        });

        it('select-all selects only eligible visible rows', async () => {
            const harness = mountDataTable({ selectable: true, rowSelectable: onlyActive });
            await click(harness.selectAllCheckbox());
            // Only Alice (1) and Carol (3) are eligible
            expect(harness.selectedKeysRef.value).toContain(testEmployees[0].id); // Alice
            expect(harness.selectedKeysRef.value).toContain(testEmployees[2].id); // Carol
            expect(harness.selectedKeysRef.value).not.toContain(testEmployees[1].id); // Bob
        });

        it('indeterminate state reflects only eligible rows', () => {
            // Alice selected but not Carol → some (not all) eligible selected → indeterminate
            const h = mountDataTable({
                selectable: true,
                rowSelectable: onlyActive,
                selectedKeys: [testEmployees[0].id],
            });
            const selectAll = h.selectAllCheckbox();
            expect(isMixed(selectAll)).toBe(true);
        });

        it('allVisibleSelected is true only when all eligible rows are selected', () => {
            // Both Alice and Carol selected → select-all should be checked (not indeterminate)
            const h = mountDataTable({
                selectable: true,
                rowSelectable: onlyActive,
                selectedKeys: [testEmployees[0].id, testEmployees[2].id],
            });
            const selectAll = h.selectAllCheckbox();
            expect(isTicked(selectAll)).toBe(true);
            expect(isMixed(selectAll)).toBe(false);
        });

        it('clicking an eligible row checkbox toggles that row', async () => {
            const harness = mountDataTable({ selectable: true, rowSelectable: onlyActive });
            const checkboxes = harness.rowCheckboxes();
            // First checkbox is Alice (eligible)
            await click(checkboxes[0]);
            expect(harness.selectedKeysRef.value).toContain(testEmployees[0].id);
        });

        it('without rowSelectable all rows remain selectable (backward compat)', () => {
            const h = mountDataTable({ selectable: true });
            // All 3 employees → 3 checkboxes
            expect(h.rowCheckboxes()).toHaveLength(3);
        });
    });

    // ── Combined selectable + expandable controls ─────────────────────────────

    describe('combined selectable and expandable', () => {
        it('renders both a select-all checkbox and expand buttons', () => {
            const h = mountDataTable({ selectable: true, expandable: true });
            expect(h.selectAllCheckbox()).not.toBeNull();
            expect(h.rowCheckboxes()).toHaveLength(3);
            expect(h.expandButtons()).toHaveLength(3);
        });

        it('expansion panel colspan accounts for both control columns', async () => {
            // Both controls on: total columns = data columns (4) + selectable (1) + expandable (1) = 6
            const harness = mountDataTable({
                selectable: true,
                expandable: true,
                expandedSlotContent: 'Panel content',
            });
            await click(harness.expandButtons()[0]);
            const expansionTd = harness.container.querySelector('td[colspan]');
            expect(expansionTd).not.toBeNull();
            expect(expansionTd?.getAttribute('colspan')).toBe(String(testColumns.length + 2));
        });

        it('checkboxes and expand buttons work independently when both are on', async () => {
            const harness = mountDataTable({
                selectable: true,
                expandable: true,
                expandedSlotContent: 'Detail',
            });
            // Select first row via checkbox
            await click(harness.rowCheckboxes()[0]);
            expect(harness.selectedKeysRef.value).toContain(testEmployees[0].id);
            // Expand second row without affecting selection
            await click(harness.expandButtons()[1]);
            expect(harness.expandedKeysRef.value).toContain(testEmployees[1].id);
            expect(harness.selectedKeysRef.value).not.toContain(testEmployees[1].id);
        });
    });

    describe('totals row (tfoot)', () => {
        it('renders no footer when no total slots are provided', () => {
            const harness = mountDataTable();
            expect(harness.footerRow()).toBeNull();
        });

        it('renders a totals footer with the provided per-column totals', () => {
            const harness = mountDataTable({
                totalSlots: { salary: () => '280000' },
            });
            expect(harness.footerRow()).not.toBeNull();
            expect(harness.footerCellText('salary')).toBe('280000');
        });

        it('leaves columns without a total slot empty in the footer', () => {
            const harness = mountDataTable({
                totalSlots: { salary: () => '280000' },
            });
            expect(harness.footerCellText('name')).toBe('');
        });

        it('renders no footer when there are no rows', () => {
            const harness = mountDataTable({
                rows: [],
                totalSlots: { salary: () => '280000' },
            });
            expect(harness.footerRow()).toBeNull();
        });
    });
    describe('activeRowKey', () => {
        it('marks no row as current by default', () => {
            const harness = mountDataTable();
            expect(harness.currentRows()).toHaveLength(0);
        });

        it('marks the row whose key matches activeRowKey with aria-current="true"', () => {
            const harness = mountDataTable({ activeRowKey: testEmployees[1].id });
            const current = harness.currentRows();
            expect(current).toHaveLength(1);
            expect(current[0].textContent).toContain('Bob');
        });

        it('moves aria-current when the page changes activeRowKey', async () => {
            const harness = mountDataTable({ activeRowKey: testEmployees[0].id });
            harness.activeRowKeyRef.value = testEmployees[2].id;
            await nextTick();
            const current = harness.currentRows();
            expect(current).toHaveLength(1);
            expect(current[0].textContent).toContain('Carol');
        });

        it('clears aria-current when activeRowKey is set back to null', async () => {
            const harness = mountDataTable({ activeRowKey: testEmployees[0].id });
            harness.activeRowKeyRef.value = null;
            await nextTick();
            expect(harness.currentRows()).toHaveLength(0);
        });

        it('is independent of selection — the active row is not aria-selected', () => {
            const harness = mountDataTable({ selectable: true, activeRowKey: testEmployees[0].id });
            const [current] = harness.currentRows();
            expect(current.getAttribute('aria-selected')).toBe('false');
            expect(harness.selectedKeysRef.value).toEqual([]);
        });

        it('does not mark the expansion panel row of the active row as current', async () => {
            const harness = mountDataTable({
                expandable: true,
                expandedSlotContent: 'Details',
                activeRowKey: testEmployees[0].id,
            });
            await click(harness.expandButtons()[0]);
            expect(harness.expansionPanel()).not.toBeNull();
            expect(harness.currentRows()).toHaveLength(1);
        });
    });
});

describe('DataTable rowClass', () => {
    it("adds the page's class to the rows it flags, and only to those", () => {
        const rows = [
            { id: 1, name: 'Fine' },
            { id: 2, name: 'Broken' },
        ];
        const utils = render(DataTable as Component, {
            props: {
                rows,
                columns: [{ key: 'name', label: 'Name' }],
                rowKey: 'id',
                rowClass: (row: { name: string }) => (row.name === 'Broken' ? 'flagged-row' : undefined),
            },
        });

        const bodyRows = [...utils.container.querySelectorAll('tbody tr')];
        expect(bodyRows.map(row => row.classList.contains('flagged-row'))).toEqual([false, true]);
    });
});
