/**
 * Menu's fixtures: the items a menu panel is made of (items, separators, labels, groups, submenus) as plain data, which
 * the page's artboards, DropdownMenu's and ContextMenu's fixtures and the tests render. `icon` names a lucide icon by
 * string; `renderMenuVocabularyEntries` turns an entry list into the Menu parts.
 */

type MenuVocabularyItemIntent = 'default' | 'destructive';

export interface MenuVocabularyItemDescriptor {
    kind: 'item';
    label: string;
    intent?: MenuVocabularyItemIntent;
    disabled?: boolean;
    inset?: boolean;
    /** Lucide icon name (e.g. 'Pencil', 'Trash2'), resolved by the consuming story. */
    icon?: string;
}

export interface MenuVocabularySeparatorDescriptor {
    kind: 'separator';
}

export interface MenuVocabularyLabelDescriptor {
    kind: 'label';
    text: string;
    inset?: boolean;
}

export interface MenuVocabularyGroupDescriptor {
    kind: 'group';
    label?: string;
    items: MenuVocabularyItemDescriptor[];
}

export interface MenuVocabularySubmenuDescriptor {
    kind: 'submenu';
    label: string;
    items: MenuVocabularyItemDescriptor[];
}

export type MenuVocabularyEntry =
    | MenuVocabularyItemDescriptor
    | MenuVocabularySeparatorDescriptor
    | MenuVocabularyLabelDescriptor
    | MenuVocabularyGroupDescriptor
    | MenuVocabularySubmenuDescriptor;

interface MenuVocabularyStoryArgs {
    entries: MenuVocabularyEntry[];
}

interface MenuVocabularyStory {
    /** Maps to the family story's export key, e.g. `Default`, `Destructive`. */
    name: string;
    args: MenuVocabularyStoryArgs;
}

export const menuVocabularyStories: MenuVocabularyStory[] = [
    {
        name: 'Default',
        args: {
            entries: [
                { kind: 'item', label: 'Edit' },
                { kind: 'item', label: 'Duplicate' },
                { kind: 'item', label: 'Archive' },
            ],
        },
    },
    {
        name: 'Destructive',
        args: {
            entries: [{ kind: 'item', label: 'Edit' }, { kind: 'separator' }, { kind: 'item', label: 'Delete', intent: 'destructive' }],
        },
    },
    {
        name: 'Disabled',
        args: {
            entries: [
                { kind: 'item', label: 'Edit' },
                { kind: 'item', label: 'Duplicate', disabled: true },
            ],
        },
    },
    {
        name: 'Inset',
        args: {
            entries: [
                { kind: 'item', label: 'Profile', inset: true },
                { kind: 'item', label: 'Settings', inset: true },
            ],
        },
    },
    {
        name: 'Icon',
        args: {
            entries: [
                { kind: 'item', label: 'Edit', icon: 'Pencil' },
                { kind: 'item', label: 'Delete', icon: 'Trash2', intent: 'destructive' },
            ],
        },
    },
    {
        name: 'Separator',
        args: {
            entries: [{ kind: 'item', label: 'Edit' }, { kind: 'separator' }, { kind: 'item', label: 'Delete', intent: 'destructive' }],
        },
    },
    {
        name: 'Label',
        args: {
            entries: [
                { kind: 'label', text: 'Account' },
                { kind: 'item', label: 'Profile' },
                { kind: 'item', label: 'Settings' },
            ],
        },
    },
    {
        name: 'Group',
        args: {
            entries: [
                {
                    kind: 'group',
                    label: 'Account',
                    items: [
                        { kind: 'item', label: 'Profile' },
                        { kind: 'item', label: 'Settings' },
                    ],
                },
                { kind: 'separator' },
                {
                    kind: 'group',
                    label: 'Actions',
                    items: [
                        { kind: 'item', label: 'Export' },
                        { kind: 'item', label: 'Delete', intent: 'destructive' },
                    ],
                },
            ],
        },
    },
    {
        name: 'Submenu',
        args: {
            entries: [
                { kind: 'item', label: 'Edit' },
                { kind: 'separator' },
                {
                    kind: 'submenu',
                    label: 'More options',
                    items: [
                        { kind: 'item', label: 'Duplicate' },
                        { kind: 'item', label: 'Archive' },
                    ],
                },
                { kind: 'separator' },
                { kind: 'item', label: 'Delete', intent: 'destructive' },
            ],
        },
    },
];
