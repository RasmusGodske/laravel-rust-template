/** UserAccountMenu's fixtures: a person who may administer and one who may not, in the sidebar and in the strip of icons. */
export interface UserAccountMenuStoryArgs {
    name: string;
    email: string;
    showsAdmin: boolean;
    collapsed: boolean;
}

export const userAccountMenuStories: { name: string; args: UserAccountMenuStoryArgs }[] = [
    { name: 'Ordinary', args: { name: 'Mette Holm', email: 'mette@example.net', showsAdmin: false, collapsed: false } },
    { name: 'Admin', args: { name: 'Mette Holm', email: 'mette@example.net', showsAdmin: true, collapsed: false } },
    { name: 'Strip', args: { name: 'Mette Holm', email: 'mette@example.net', showsAdmin: false, collapsed: true } },
];
