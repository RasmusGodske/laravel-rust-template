import { h } from 'vue';
import type { Component } from 'vue';
import { Pencil, Trash2 } from 'lucide-vue-next';
import MenuItem from './MenuItem.vue';
import MenuSeparator from './MenuSeparator.vue';
import MenuLabel from './MenuLabel.vue';
import MenuGroup from './MenuGroup.vue';
import MenuSub from './MenuSub.vue';
import MenuSubTrigger from './MenuSubTrigger.vue';
import MenuSubContent from './MenuSubContent.vue';
import type { MenuVocabularyEntry } from './menuVocabulary.fixtures';

/**
 * Turns a shared vocabulary entry list (menuVocabulary.fixtures.ts) into a
 * real Menu* composition — the ONE Vue-side renderer both DropdownMenu.stories.ts
 * and ContextMenu.stories.ts import, rather than each hand-rolling their own
 * (R1.2 made visual: the SAME rendering of the SAME data under both roots).
 *
 * Icon names are resolved locally from lucide-vue-next — the shared args file
 * stays icon-library-agnostic (see its own docblock).
 */
const ICONS_BY_NAME: Record<string, Component> = { Pencil, Trash2 };

export function renderMenuVocabularyEntries(entries: MenuVocabularyEntry[]) {
    return entries.map((entry, i) => {
        switch (entry.kind) {
            case 'item': {
                const Icon = entry.icon ? ICONS_BY_NAME[entry.icon] : undefined;
                return h(
                    MenuItem,
                    { key: i, intent: entry.intent, disabled: entry.disabled, inset: entry.inset },
                    {
                        default: () => [Icon ? h(Icon, { 'aria-hidden': 'true', class: 'size-4' }) : null, entry.label],
                    },
                );
            }
            case 'separator':
                return h(MenuSeparator, { key: i });
            case 'label':
                return h(MenuLabel, { key: i, inset: entry.inset }, { default: () => entry.text });
            case 'group':
                return h(
                    MenuGroup,
                    { key: i },
                    {
                        default: () => [
                            entry.label ? h(MenuLabel, null, { default: () => entry.label }) : null,
                            ...renderMenuVocabularyEntries(entry.items),
                        ],
                    },
                );
            case 'submenu':
                return h(
                    MenuSub,
                    { key: i },
                    {
                        default: () => [
                            h(MenuSubTrigger, null, { default: () => entry.label }),
                            h(MenuSubContent, null, {
                                default: () => renderMenuVocabularyEntries(entry.items),
                            }),
                        ],
                    },
                );
            default:
                return null;
        }
    });
}
