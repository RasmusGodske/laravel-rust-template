/** Pressable's fixtures: the rows the page's artboards draw, each with the classes its surroundings give it. */
export interface PressableRowFixture {
    label: string;
    disabled?: boolean;
}

/** Rows that are pressable and drawn by their own classes, one of them not available. */
export const pressableRowFixtures: PressableRowFixture[] = [
    { label: 'January report' },
    { label: 'February report' },
    { label: 'March report', disabled: true },
];
