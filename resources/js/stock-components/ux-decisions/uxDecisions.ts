/**
 * The UX decisions: choices about what a person sees or does that more than one page will face, answered once.
 *
 * This is a starting list. A project is meant to change it: to add a question when the first page meets a choice the next page
 * will face too, and to change an answer here and nowhere else (a page that does not fit an answer changes the list first, never
 * differs from it). Keys are never renamed or reused: one that is no longer needed goes into `retiredKeys`.
 *
 * Shape: a question says what it decides, what it covers and what it does not; each situation says when it is the case and has an
 * answer for every screen in `screens` (a missing answer does not compile). A key is `<question>.<situation>`, or with `@<screen>`
 * for something made for one screen only. A page points to the keys it rests on in the `UX decisions:` line of its purpose.
 */
export const screens = ['wide', 'phone'] as const;
export type Screen = (typeof screens)[number];

export interface UxSituation {
    /** The case this is: what can happen, not what is there today. */
    when: string;
    /** What is built, for each kind of screen. */
    answers: Record<Screen, string>;
}

export interface UxQuestion {
    decides: string;
    covers: string;
    doesNotCover: string;
    situations: Record<string, UxSituation>;
}

export const uxDecisions = {
    'collection-display': {
        decides: 'how a list of things is shown',
        covers: 'a list of the same kind of thing that a person looks through',
        doesNotCover: 'the options of a choice, the rows of a form, a menu',
        situations: {
            'can-grow': {
                when: 'the list may one day hold more than about 10',
                answers: { wide: 'table-in-panel', phone: 'row-list' },
            },
            'stays-small': {
                when: 'the list never will',
                answers: { wide: 'small-list-card', phone: 'small-list-card' },
            },
        },
    },
    'row-actions-display': {
        decides: 'how the actions of a row of a list are shown',
        covers: 'what can be done to one row of a list',
        doesNotCover: 'the actions of the page itself',
        situations: {
            one: {
                when: 'the rows of this list can have one action',
                answers: { wide: 'row-button', phone: 'row-button' },
            },
            several: {
                when: 'the rows can have more than one action, also when a given row has only one now',
                answers: { wide: 'actions-menu', phone: 'actions-menu' },
            },
        },
    },
    'form-placement': {
        decides: 'where a form opens',
        covers: 'a form for making or changing something, opened from a page',
        doesNotCover: 'a page that is the form (personal settings), search fields and filters',
        situations: {
            small: {
                when: 'the form has up to 3 fields',
                answers: { wide: 'dialog', phone: 'full-screen-dialog' },
            },
            large: {
                when: 'the form has more than 3 fields',
                answers: { wide: 'page', phone: 'page' },
            },
        },
    },
    'action-feedback': {
        decides: 'how a person is told what became of what they did',
        covers: 'an action that saves, sends or changes something',
        doesNotCover: 'validation shown before the action is sent',
        situations: {
            worked: {
                when: 'what the person did worked',
                answers: { wide: 'toast', phone: 'toast' },
            },
            failed: {
                when: 'it did not work',
                answers: { wide: 'message-at-field', phone: 'message-at-field' },
            },
        },
    },
    'action-confirmation': {
        decides: 'what a person is asked before an action goes through',
        covers: 'an action that changes or removes something',
        doesNotCover: 'a form the person fills in and sends',
        situations: {
            'can-be-undone': {
                when: 'the person can put it back themselves',
                answers: { wide: 'no-question', phone: 'no-question' },
            },
            'only-itself': {
                when: 'it cannot be undone and nothing else goes with it',
                answers: { wide: 'confirmation-dialog', phone: 'confirmation-dialog' },
            },
            'reaches-further': {
                when: 'other things go with it',
                answers: { wide: 'confirmation-dialog-with-consequences', phone: 'confirmation-dialog-with-consequences' },
            },
        },
    },
    'unavailable-display': {
        decides: 'how something a person cannot use is shown',
        covers: 'a button, a link or a menu entry',
        doesNotCover: 'a whole page that a person may not open',
        situations: {
            'never-allowed': {
                when: 'this person may not do it',
                answers: { wide: 'left-out', phone: 'left-out' },
            },
            'blocked-now': {
                when: 'they may, but not right now',
                answers: { wide: 'greyed-with-tooltip', phone: 'greyed-with-text' },
            },
        },
    },
    'empty-display': {
        decides: 'what an empty list says',
        covers: 'a list, a table or a panel with nothing in it',
        doesNotCover: 'a field with no value',
        situations: {
            'nothing-yet': {
                when: 'nothing is there and it is made on this page',
                answers: { wide: 'reason-and-same-button', phone: 'reason-and-same-button' },
            },
            'made-elsewhere': {
                when: 'nothing is there and it is made on another page',
                answers: { wide: 'reason-and-link-button', phone: 'reason-and-link-button' },
            },
            'nothing-to-make': {
                when: 'nothing is there and nothing can be made from here (it appears by itself, or is made where this person cannot)',
                answers: { wide: 'reason-only', phone: 'reason-only' },
            },
            'nothing-matches': {
                when: 'the filters leave nothing',
                answers: { wide: 'says-so-and-clear-button', phone: 'says-so-and-clear-button' },
            },
        },
    },
    'page-actions-placement': {
        decides: 'where the actions of a page sit',
        covers: 'the buttons that act on the page or on the thing it shows',
        doesNotCover: 'the button of a form, a row of a list',
        situations: {
            main: {
                when: 'the most used action of the page',
                answers: { wide: 'top-right-filled', phone: 'top-right-filled' },
            },
            frequent: {
                when: 'others used often, at most two',
                answers: { wide: 'beside-main-outlined', phone: 'actions-menu' },
            },
            rest: {
                when: 'everything else, and everything that destroys',
                answers: { wide: 'actions-menu', phone: 'actions-menu' },
            },
        },
    },
    'record-sections-display': {
        decides: 'how the parts of one thing are laid out',
        covers: 'a page about one thing with several parts',
        doesNotCover: 'a list of things',
        situations: {
            'little-to-show': {
                when: 'everything about the thing fits on about one screen',
                answers: { wide: 'one-page', phone: 'one-page' },
            },
            'much-to-show': {
                when: 'it does not',
                answers: { wide: 'tabs-overview-first', phone: 'tabs-scrolled-sideways' },
            },
        },
    },
    'column-sorting': {
        decides: 'which column headings sort a table',
        covers: 'the headings of a table',
        doesNotCover: 'filtering a column',
        situations: {
            'quick-and-useful': {
                when: 'the server can sort the whole list by the column quickly, and people would use that order',
                answers: { wide: 'heading-sorts', phone: 'list-order' },
            },
            'slow-or-unused': {
                when: 'either is not so (a column in dynamic JSON, long text, actions)',
                answers: { wide: 'plain-heading', phone: 'plain-heading' },
            },
        },
    },
    'new-thing-wording': {
        decides: 'the word for making something',
        covers: 'the button, the title and the button that finishes',
        doesNotCover: 'changing or deleting something',
        situations: {
            'made-now': {
                when: 'a thing that does not exist yet is made',
                answers: { wide: 'create-x', phone: 'create-x' },
            },
            'already-exists': {
                when: 'something that exists is put into something else',
                answers: { wide: 'add-x', phone: 'add-x' },
            },
        },
    },
    'one-time-secret-display': {
        decides: 'how a secret that is shown only once is shown',
        covers: 'a token or a key made a moment ago, which the server cannot show again',
        doesNotCover: 'a secret a person types, and a value that can always be read again',
        situations: {
            'just-made': {
                when: 'the secret was made a moment ago and is shown this once',
                answers: { wide: 'secret-dialog', phone: 'secret-dialog' },
            },
            'already-shown': {
                when: 'it has been shown',
                answers: { wide: 'never-again', phone: 'never-again' },
            },
        },
    },
} as const satisfies Record<string, UxQuestion>;

/** Keys that are no longer used. A key is never reused for something else. */
export const retiredKeys: readonly string[] = [];
