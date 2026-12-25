<script setup lang="ts">
/**
 * ActionMenu — thin preset for the actions of a row.
 *
 * Renders an outlined button that says "Actions" (UX decision `row-actions-display.several`: a person is
 * told there is more to do, not left to guess what three dots hide) plus a list of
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
 *   label — the word on the trigger button, default 'Actions'.
 */
import type { PropType } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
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
     * The word on the trigger button.
     */
    label: {
        type: String,
        default: 'Actions',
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
            <Button variant="outline" size="sm" :data-ux-decision="props.uxDecision">
                {{ props.label }}
                <ChevronDown aria-hidden="true" class="size-4" />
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
