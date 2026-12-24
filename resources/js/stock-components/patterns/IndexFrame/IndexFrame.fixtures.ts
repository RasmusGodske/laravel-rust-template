/**
 * IndexFrame's fixtures: the header's words and a few rows and cards for the bodies its page shows. Plain data, which the
 * page's artboards and the tests render.
 */
export const indexFrameHeader = {
    title: 'Contacts',
    description: 'The people and companies you write to. Add one to keep a note of when you last spoke.',
};

/** The words the library page's artboards show, so that no artboard carries text of its own. */
export const indexFrameDemoWords = {
    groups: 'Groups',
    newContact: 'New contact',
    newGroup: 'New group',
    searchContacts: 'Search contacts',
    contacts: 'contacts',
};

export interface IndexFrameDemoRow {
    id: string;
    name: string;
    company: string;
    lastContact: string;
}

export const indexFrameDemoRows: ReadonlyArray<IndexFrameDemoRow> = [
    { id: '1', name: 'Ada Lindgren', company: 'Northwind', lastContact: '2 days ago' },
    { id: '2', name: 'Bo Hartmann', company: 'Acme Labs', lastContact: 'Last week' },
    { id: '3', name: 'Clara Voss', company: 'Orbit', lastContact: '3 Dec 2026' },
];

export const indexFrameDemoCards: ReadonlyArray<{ id: string; title: string; text: string }> = [
    { id: '1', title: 'Introductions', text: 'People you were introduced to this month.' },
    { id: '2', title: 'Follow-ups', text: 'Conversations waiting on a reply.' },
    { id: '3', title: 'Archive', text: 'Contacts you no longer write to.' },
];
