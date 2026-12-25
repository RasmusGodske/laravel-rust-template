<script setup lang="ts">
/**
 * ActionMenu — thin preset for row-action "⋮" menus.
 *
 * Renders a ghost icon-button trigger (MoreVertical / kebab icon) plus a list of
 * items. Intended for the dominant row-action use case where a table row or card
 * needs a small contextual menu. For richer menus with groups, labels, or custom
 * triggers, use the base DropdownMenu primitive instead.
 *
 * API:
 *   items — array of MenuItemDescriptor ({ label, icon?, onSelect, intent?,
 *           disabled? } — the shared Level-1 shape, @/stock-components/primitives/Menu)
 *           rendered as MenuItems in declaration order.
 *   align — content alignment ('start'|'center'|'end'), default 'end'.
 *   side  — which side the content appears on, default 'bottom'.
 *   label — accessible label for the trigger button, default 'Row actions'.
 */
import type { PropType } from 'vue';
import { MoreVertical } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import { MenuItem } from '@/stock-components/primitives/Menu';
import type { MenuItemDescriptor } from '@/stock-components/primitives/Menu';
import DropdownMenu from './DropdownMenu.vue';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';


type DropdownMenuSide = 'top' | 'right' | 'bottom' | 'left';
type DropdownMenuAlign = 'start' | 'center' | 'end';

const props = defineProps({
    /** The UX decision this component is the answer to (the list: `ux-decisions/uxDecisions.ts`); it accepts only the situations it answers. */
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'actions-menu'>>,
        required: true,
    },
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /**
     * Items to render in the menu.
     */
    items: {
        type: Array as PropType<MenuItemDescriptor[]>,
        required: true,
    },
    /**
     * Accessible label for the trigger button.
     */
    label: {
        type: String,
        default: 'Row actions',
    },
    /**
     * Content alignment relative to the trigger.
     */
    align: {
        type: String as PropType<DropdownMenuAlign>,
        default: 'end',
    },
    /**
     * Which side the content appears on.
     */
    side: {
        type: String as PropType<DropdownMenuSide>,
        default: 'bottom',
    },
});
</script>

<template>
    <DropdownMenu :componentEnvironment="componentEnvironment" :align="props.align" :side="props.side">
        <template #trigger>
            <Button variant="ghost" size="icon-sm" :aria-label="props.label" :data-ux-decision="props.uxDecision">
                <MoreVertical aria-hidden="true" class="size-5" />
            </Button>
        </template>

        <MenuItem
            v-for="item in props.items"
            :key="item.label"
            :intent="item.intent ?? 'default'"
            :disabled="item.disabled ?? false"
            @select="item.onSelect"
        >
            <component :is="item.icon" v-if="item.icon" aria-hidden="true" class="size-4" />
            {{ item.label }}
        </MenuItem>
    </DropdownMenu>
</template>
