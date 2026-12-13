/**
 * DataTable's fixtures: the tables it draws, as plain data (a list of people, the column sets and the table's states),
 * which the page's artboards and the tests render. A row predicate is not data, so `rowSelectablePredicate` names one.
 */

/** Laravel paginator `links` shape — the standard shape from `$paginator->links()`. */
export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Employee {
    id: number;
    name: string;
    role: string;
    department: string;
    salary: number;
    status: 'active' | 'inactive';
    startDate: string;
}

export const employees: Employee[] = [
    { id: 1, name: 'Alice Johnson', role: 'Engineer', department: 'Engineering', salary: 95000, status: 'active', startDate: '2021-03-15' },
    { id: 2, name: 'Bob Smith', role: 'Designer', department: 'Product', salary: 88000, status: 'active', startDate: '2020-07-01' },
    { id: 3, name: 'Carol White', role: 'Manager', department: 'Engineering', salary: 120000, status: 'active', startDate: '2019-01-10' },
    { id: 4, name: 'David Lee', role: 'Analyst', department: 'Finance', salary: 75000, status: 'inactive', startDate: '2022-05-20' },
    { id: 5, name: 'Eva Martinez', role: 'Engineer', department: 'Engineering', salary: 92000, status: 'active', startDate: '2021-11-08' },
];

export type EmployeeColumn = {
    key: keyof Employee | (string & {});
    label: string;
    align?: 'left' | 'right' | 'center';
    width?: string;
    nowrap?: boolean;
    sticky?: 'left' | 'right';
    sortable?: boolean;
    headerClass?: string;
};

/** Standard column set used by most stories. */
export const baseColumns: EmployeeColumn[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role' },
    { key: 'department', label: 'Department' },
    { key: 'status', label: 'Status' },
];

/** Columns including a right-aligned numeric column. */
export const columnsWithNumeric: EmployeeColumn[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role' },
    { key: 'department', label: 'Department' },
    { key: 'salary', label: 'Salary', align: 'right', sortable: true },
    { key: 'status', label: 'Status' },
];

/** Columns with a sticky-left frozen column + extra columns to force horizontal scroll. */
export const columnsWithStickyLeft: EmployeeColumn[] = [
    { key: 'name', label: 'Name', sticky: 'left', width: '180px' },
    { key: 'role', label: 'Role', width: '160px' },
    { key: 'department', label: 'Department', width: '160px' },
    { key: 'salary', label: 'Salary', align: 'right', width: '140px' },
    { key: 'status', label: 'Status', width: '120px' },
    { key: 'startDate', label: 'Start Date', width: '140px' },
];

/**
 * A bold-styled sortable column: `headerClass` is added to the label, not put in
 * its place, so the header stays sortable while its label reads bold.
 */
export const columnsWithBoldHeader: EmployeeColumn[] = [
    { key: 'name', label: 'Name', sortable: true, headerClass: 'font-bold' },
    { key: 'role', label: 'Role' },
    { key: 'department', label: 'Department' },
    { key: 'status', label: 'Status' },
];

/** Columns for layout="fixed" story. */
export const fixedColumns: EmployeeColumn[] = [
    { key: 'name', label: 'Name', width: '200px' },
    { key: 'role', label: 'Role', width: '140px' },
    { key: 'department', label: 'Department', width: '160px' },
    { key: 'salary', label: 'Salary', align: 'right', width: '120px' },
    { key: 'status', label: 'Status', width: '100px' },
];

/**
 * Multi-page paginator links — 10 pages, page 3 active, with an ellipsis.
 * Follows the standard Laravel paginator `links` shape exactly.
 */
export const multiPageLinks: PaginationLink[] = [
    { url: '/employees?page=2', label: '&laquo; Previous', active: false },
    { url: '/employees?page=1', label: '1', active: false },
    { url: '/employees?page=2', label: '2', active: false },
    { url: null, label: '3', active: true },
    { url: '/employees?page=4', label: '4', active: false },
    { url: '/employees?page=5', label: '5', active: false },
    { url: null, label: '...', active: false },
    { url: '/employees?page=10', label: '10', active: false },
    { url: '/employees?page=4', label: 'Next &raquo;', active: false },
];

export interface DataTableStoryArgs {
    rows: Employee[];
    columns: EmployeeColumn[];
    layout?: 'auto' | 'fixed';
    density?: 'comfortable' | 'compact';
    loading?: boolean;
    skeletonRows?: number;
    selectable?: boolean;
    /**
     * Per-row eligibility predicate for the `WithRowSelection` story.
     * Not a DataTable prop directly — the story reads this and passes it as `rowSelectable`.
     * Kept as pure data: a named predicate.
     */
    rowSelectablePredicate?: 'activeOnly';
    expandable?: boolean;
    sort?: { key: string; dir: 'asc' | 'desc' } | null;
    pagination?: PaginationLink[] | { page: number; perPage: number; total: number };
    /** The page's active row — the one whose detail is open (not selection). */
    activeRowKey?: string | number | null;
    /** Label for the story (metadata, not a prop). */
    storyLabel?: string;
}

interface DataTableStory {
    name: string;
    args: DataTableStoryArgs;
}

export const dataTableStories: DataTableStory[] = [
    {
        name: 'Default',
        args: {
            rows: employees,
            columns: baseColumns,
        },
    },
    {
        name: 'NumericColumn',
        args: {
            rows: employees,
            columns: columnsWithNumeric,
            sort: { key: 'salary', dir: 'desc' },
        },
    },
    {
        name: 'StickyLeftColumn',
        args: {
            rows: employees,
            columns: columnsWithStickyLeft,
        },
    },
    {
        name: 'Selectable',
        args: {
            rows: employees,
            columns: baseColumns,
            selectable: true,
        },
    },
    {
        name: 'Expandable',
        args: {
            rows: employees,
            columns: baseColumns,
            expandable: true,
        },
    },
    {
        name: 'FixedLayout',
        args: {
            rows: employees,
            columns: fixedColumns,
            layout: 'fixed',
        },
    },
    {
        name: 'Compact',
        args: {
            rows: employees,
            columns: baseColumns,
            density: 'compact',
        },
    },
    {
        name: 'Loading',
        args: {
            rows: [],
            columns: baseColumns,
            loading: true,
            skeletonRows: 5,
        },
    },
    {
        name: 'Empty',
        args: {
            rows: [],
            columns: baseColumns,
            loading: false,
        },
    },
    {
        name: 'WithPagination',
        args: {
            rows: employees,
            columns: baseColumns,
            pagination: multiPageLinks,
        },
    },
    {
        name: 'WithRowSelection',
        args: {
            rows: employees,
            columns: baseColumns,
            selectable: true,
            // Only 'active' employees are eligible — Alice, Bob... status varies.
            // The story picks up `rowSelectablePredicate` and maps it to the real fn.
            rowSelectablePredicate: 'activeOnly',
        },
    },
    {
        // Appended at the end (not inserted mid-array) — DataTable.stories.ts references
        // entries by fixed numeric index; inserting earlier would silently shift every
        // subsequent story's args.
        name: 'BoldHeaderColumn',
        args: {
            rows: employees,
            columns: columnsWithBoldHeader,
        },
    },
    {
        // The page's active row (its detail is open beside the table) — brand
        // tint + leading brand bar, `aria-current="true"`. Not selection.
        name: 'ActiveRow',
        args: {
            rows: employees,
            columns: baseColumns,
            activeRowKey: 2,
        },
    },
    {
        // Active row alongside selection and a sticky-left column: the sticky
        // and control cells take the active tint too, and active wins over
        // selected on a row that is both.
        name: 'ActiveRowWithStickyAndSelection',
        args: {
            rows: employees,
            columns: columnsWithStickyLeft,
            selectable: true,
            activeRowKey: 3,
        },
    },
    {
        // Controlled pagination: object form pages by events (no page address change).
        name: 'WithControlledPagination',
        args: {
            rows: employees,
            columns: baseColumns,
            pagination: { page: 2, perPage: 10, total: 38 },
        },
    },
];
