import type { Component } from 'vue';

/** One choice of the account menu: its text, an icon of the stock set's icon library, and an id the menu hands back when it is chosen. */
export interface AccountMenuEntry {
    id: string;
    label: string;
    icon?: Component;
    /** `destructive` draws the choice as one that ends something (signing out). */
    intent?: 'default' | 'destructive';
}

/** A group of choices; the menu draws a separator between groups. */
export interface AccountMenuGroup {
    entries: AccountMenuEntry[];
}
