/**
 * TransferList's fixtures: moments of an editor's life (choosing, editing with a baseline, first load, a reload, an
 * error, nothing chosen, everything chosen, busy) as plain data, which the page's artboards and the tests render. The
 * results are fixed: each state is one moment, not a running query.
 */
interface TransferListStoryPerson {
    id: number;
    name: string;
    email: string;
}

export interface TransferListStoryResult {
    rows: TransferListStoryPerson[];
    total: number;
    scopeTotal: number;
    loading: boolean;
    error: string | null;
}

export interface TransferListStoryArgs {
    modelValue: number[];
    baseline?: number[];
    directory: TransferListStoryResult;
    selected: TransferListStoryResult;
    busy?: boolean;
    /** Render inside a forced-open Modal instead of standalone. */
    inModal?: boolean;
}

/**
 * 'WithTickedRows' shares the standalone data: ticking is internal state, so both stories tick the
 * first two directory rows in a `play` function before the screenshot.
 */
interface TransferListStory {
    name: string;
    args: TransferListStoryArgs;
}

const people: TransferListStoryPerson[] = [
    { id: 1, name: 'Alice Johnson', email: 'alice@example.com' },
    { id: 2, name: 'Bob Smith', email: 'bob@example.com' },
    { id: 3, name: 'Carla Nguyen', email: 'carla@example.com' },
    { id: 4, name: 'Dmitri Volkov', email: 'dmitri@example.com' },
    { id: 5, name: 'Elena Rossi', email: 'elena@example.com' },
    { id: 6, name: 'Farid Haddad', email: 'farid@example.com' },
    { id: 7, name: 'Greta Lindqvist', email: 'greta@example.com' },
    { id: 8, name: 'Hiro Tanaka', email: 'hiro@example.com' },
    { id: 9, name: 'Ines Duarte', email: 'ines@example.com' },
    { id: 10, name: 'Jonas Berg', email: 'jonas@example.com' },
];

const byId = (...ids: number[]): TransferListStoryPerson[] => ids.map(id => people.find(p => p.id === id) as TransferListStoryPerson);

function loaded(rows: TransferListStoryPerson[], total: number = rows.length, scopeTotal: number = total): TransferListStoryResult {
    return { rows, total, scopeTotal, loading: false, error: null };
}

const emptyLoading: TransferListStoryResult = { rows: [], total: 0, scopeTotal: 0, loading: true, error: null };

/** Four people are chosen: the directory lists the other six, Selected the four. */
const standalone: TransferListStoryArgs = {
    modelValue: [1, 2, 3, 4],
    directory: loaded(byId(5, 6, 7, 8, 9, 10), 24),
    selected: loaded(byId(1, 2, 3, 4)),
};

/**
 * Editing an existing selection: 1–4 were chosen when the editor opened; 5 was added and 4 removed
 * since. Dmitri (4) is in the directory list so the removed row has a name to show.
 */
const withBaseline: TransferListStoryArgs = {
    modelValue: [1, 2, 3, 5],
    baseline: [1, 2, 3, 4],
    directory: loaded(byId(4, 6, 7, 8, 9, 10), 24),
    selected: loaded(byId(5, 1, 2, 3)),
};

export const transferListStories: TransferListStory[] = [
    { name: 'Standalone', args: standalone },
    { name: 'WithBaseline', args: withBaseline },
    { name: 'FirstLoad', args: { modelValue: [], directory: emptyLoading, selected: emptyLoading } },
    {
        name: 'Refetching',
        args: { ...standalone, directory: { ...standalone.directory, loading: true } },
    },
    {
        name: 'NothingSelected',
        args: { modelValue: [], directory: loaded(byId(1, 2, 3, 4, 5, 6, 7, 8), 28), selected: loaded([]) },
    },
    {
        name: 'EverythingAdded',
        args: { modelValue: [1, 2, 3, 4], directory: loaded([]), selected: loaded(byId(1, 2, 3, 4)) },
    },
    {
        name: 'ErrorState',
        args: {
            ...standalone,
            directory: { rows: [], total: 0, scopeTotal: 0, loading: false, error: 'The server did not answer in time.' },
        },
    },
    { name: 'WithTickedRows', args: standalone },
    { name: 'Busy', args: { ...standalone, busy: true } },
    { name: 'InModal', args: { ...standalone, inModal: true } },
    { name: 'InModalWithBaseline', args: { ...withBaseline, inModal: true } },
];
