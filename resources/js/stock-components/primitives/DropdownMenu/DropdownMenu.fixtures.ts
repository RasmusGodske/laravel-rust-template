/**
 * DropdownMenu's fixtures: its menus as plain data, which the page's artboards and the tests render. Each menu is open,
 * so its panel shows; its content is the Menu parts' shared compositions (Menu/menuVocabulary.fixtures.ts), and
 * ActionMenu's rows are item descriptors that do nothing.
 */
import { menuVocabularyStories } from '@/stock-components/primitives/Menu/menuVocabulary.fixtures';
import type { MenuVocabularyEntry } from '@/stock-components/primitives/Menu/menuVocabulary.fixtures';
import type { MenuItemDescriptor } from '@/stock-components/primitives/Menu';

type DropdownMenuSide = 'top' | 'right' | 'bottom' | 'left';
type DropdownMenuAlign = 'start' | 'center' | 'end';

export interface DropdownMenuStoryArgs {
    /** Open, so the panel shows. */
    open: boolean;
    side: DropdownMenuSide;
    align: DropdownMenuAlign;
    /** Visible text label on the trigger button. */
    trigger: string;
    /** Shared vocabulary compositions — see Menu/menuVocabulary.fixtures.ts. */
    entries: MenuVocabularyEntry[];
    /** Optional class for the content panel (e.g. 'w-56'). */
    contentClass?: string;
}

interface DropdownMenuStory {
    name: string;
    args: DropdownMenuStoryArgs;
}

/** The 9 shared vocabulary compositions, each forced open with default placement. */
export const dropdownMenuStories: DropdownMenuStory[] = menuVocabularyStories.map(({ name, args }) => ({
    name,
    args: {
        open: true,
        side: 'bottom',
        align: 'start',
        trigger: 'Open menu',
        entries: args.entries,
        contentClass: 'w-56',
    },
}));

/** Where the panel sits against the trigger (a context menu has no side or alignment), with the first composition as content. */
export const placementStories: DropdownMenuStory[] = [
    {
        name: 'AlignEnd',
        args: {
            open: true,
            side: 'bottom',
            align: 'end',
            trigger: 'Open menu',
            entries: menuVocabularyStories[0].args.entries,
            contentClass: 'w-40',
        },
    },
    {
        name: 'SideRight',
        args: {
            open: true,
            side: 'right',
            align: 'start',
            trigger: 'Open menu',
            entries: menuVocabularyStories[0].args.entries,
            contentClass: 'w-40',
        },
    },
];

// ActionMenu: a preset with its own items, not the shared compositions.

export interface ActionMenuStoryArgs {
    /** Open, so the panel shows. */
    open: boolean;
    /** Accessible label for the trigger button. */
    label: string;
    /** Items list rendered as MenuItemDescriptors. */
    items: MenuItemDescriptor[];
    align: DropdownMenuAlign;
}

interface ActionMenuStory {
    name: string;
    args: ActionMenuStoryArgs;
}

export const actionMenuStories: ActionMenuStory[] = [
    {
        name: 'ActionMenuDefault',
        args: {
            open: true,
            label: 'Row actions',
            align: 'end',
            items: [
                { label: 'Edit', onSelect: () => {} },
                { label: 'Duplicate', onSelect: () => {} },
                { label: 'Delete', intent: 'destructive', onSelect: () => {} },
            ],
        },
    },
];
