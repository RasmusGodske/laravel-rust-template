/**
 * Card's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. A card's
 * content is markup, so the text in it lives here as data: a heading, a line under it and an emphasised figure.
 */
export type CardPadding = 'default' | 'spacious';

export interface CardStoryArgs {
    padding?: CardPadding;
    /** Card heading. */
    title: string;
    /** Supporting line under the heading. */
    subtitle: string;
    /** The emphasised figure. */
    amount: string;
}

interface CardStory {
    name: string;
    args: CardStoryArgs;
}

/** The one axis Card varies on: padding (default p-4 | spacious p-6). */
export const cardStories: CardStory[] = [
    {
        name: 'Default',
        args: { padding: 'default', title: 'Q2 revenue', subtitle: 'Booked in the current quarter', amount: 'kr 48,200' },
    },
    {
        name: 'Spacious',
        args: { padding: 'spacious', title: 'Q2 revenue', subtitle: 'Booked in the current quarter', amount: 'kr 48,200' },
    },
];
