/** UserAccountMenu's fixtures: a person in the sidebar and in the strip of icons. */
export interface UserAccountMenuStoryArgs {
    name: string;
    email: string;
    collapsed: boolean;
}

export const userAccountMenuStories: { name: string; args: UserAccountMenuStoryArgs }[] = [
    { name: 'Sidebar', args: { name: 'Mette Holm', email: 'mette@example.net', collapsed: false } },
    { name: 'Strip', args: { name: 'Mette Holm', email: 'mette@example.net', collapsed: true } },
];
