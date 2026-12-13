/**
 * ContextMenu's fixtures: the menus it opens, as plain data, which the page's artboards and the tests render. The
 * entries are the shared menu items' fixtures; `trigger` is the region's text, `clientX`/`clientY` where the right-click
 * lands.
 */
import { menuVocabularyStories } from '@/stock-components/primitives/Menu/menuVocabulary.fixtures';
import type { MenuVocabularyEntry } from '@/stock-components/primitives/Menu/menuVocabulary.fixtures';

export interface ContextMenuStoryArgs {
    /** Visible text on the trigger region. */
    trigger: string;
    /** The menu's items: the shared menu items' fixtures. */
    entries: MenuVocabularyEntry[];
    /** Optional class for the content panel (its width). */
    contentClass?: string;
    /** Where the right-click that opens the menu lands, fixed so the panel opens at the same place every time. */
    clientX: number;
    clientY: number;
}

interface ContextMenuStory {
    name: string;
    args: ContextMenuStoryArgs;
}

export const contextMenuStories: ContextMenuStory[] = menuVocabularyStories.map(({ name, args }) => ({
    name,
    args: {
        trigger: 'Right-click me',
        entries: args.entries,
        contentClass: 'w-56',
        clientX: 120,
        clientY: 90,
    },
}));
