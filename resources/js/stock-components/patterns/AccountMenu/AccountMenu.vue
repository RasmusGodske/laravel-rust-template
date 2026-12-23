<script setup lang="ts">
/**
 * AccountMenu — the account at the foot of a sidebar: one compact button (an avatar, a name and a second line, a small up-and-down chevron) that opens a menu.
 * In a strip of icons (`collapsed`) the button is the avatar alone and the menu opens beside it. It knows nothing of users or sign-in: it is handed the name,
 * the second line (the email) and its entries, and says which entry was chosen.
 *
 * A project adds to it without changing it: `extra` takes groups, entries or content of its own (Menu parts) after the entries it was handed, and `footer`
 * takes whatever sits at the very bottom of the menu, such as a line that says which version of the service this is.
 *
 * Props:
 *   - name         the person's name (the avatar's initials come from it).
 *   - detail       the line under the name, and the top of the open menu unless `menuLabel` says otherwise (the email).
 *   - menuLabel    what the top of the open menu shows; left out, it is `detail`.
 *   - groups       the entries, in groups.
 *   - collapsed    the strip of icons: the avatar alone.
 *   - v-model:open the open state; uncontrolled when not bound.
 * Emits `select` with the id of the entry that was chosen.
 */
import type { PropType } from 'vue';
import { ChevronsUpDown } from 'lucide-vue-next';
import { Avatar } from '@/stock-components/primitives/Avatar';
import { Button } from '@/stock-components/primitives/Button';
import { DropdownMenu } from '@/stock-components/primitives/DropdownMenu';
import { MenuItem, MenuLabel, MenuSeparator } from '@/stock-components/primitives/Menu';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/stock-components/lib/generated';
import type { AccountMenuGroup } from './accountMenu.types';

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    name: { type: String, required: true },
    detail: { type: String, default: '' },
    menuLabel: { type: String, default: undefined },
    groups: { type: Array as PropType<AccountMenuGroup[]>, default: () => [] },
    collapsed: { type: Boolean, default: false },
});
const emit = defineEmits<{ select: [id: string] }>();
const open = defineModel<boolean | undefined>('open');
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <DropdownMenu
        v-model:open="open"
        :component-environment="componentEnvironment"
        :side="collapsed ? 'right' : 'top'"
        :align="collapsed ? 'end' : 'start'"
        content-class="w-60"
    >
        <template #trigger>
            <Button
                v-if="collapsed"
                variant="ghost"
                size="icon"
                class="mx-auto flex"
                :aria-label="t('stock-account-menu-account')"
            >
                <Avatar :name="name" size="sm" />
            </Button>
            <Button
                v-else
                variant="ghost"
                class="h-auto w-full justify-start gap-3 px-2 py-2 text-start"
                :aria-label="t('stock-account-menu-account')"
            >
                <Avatar :name="name" size="sm" />
                <span class="flex min-w-0 flex-1 flex-col">
                    <span class="truncate text-sm font-medium text-foreground">{{ name }}</span>
                    <span v-if="detail" class="truncate text-xs font-normal text-muted-foreground">{{ detail }}</span>
                </span>
                <ChevronsUpDown class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Button>
        </template>
        <MenuLabel v-if="menuLabel ?? detail">{{ menuLabel ?? detail }}</MenuLabel>
        <template v-for="(group, index) in groups" :key="index">
            <MenuSeparator v-if="index > 0" />
            <MenuItem
                v-for="entry in group.entries"
                :key="entry.id"
                :intent="entry.intent ?? 'default'"
                @select="emit('select', entry.id)"
            >
                <component :is="entry.icon" v-if="entry.icon" class="size-4" aria-hidden="true" />
                {{ entry.label }}
            </MenuItem>
        </template>
        <slot name="extra" />
        <template v-if="$slots.footer">
            <MenuSeparator />
            <div class="px-2 py-1.5 text-xs text-muted-foreground"><slot name="footer" /></div>
        </template>
    </DropdownMenu>
</template>
