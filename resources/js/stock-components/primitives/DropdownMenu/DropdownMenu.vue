<script setup lang="ts">
/**
 * Canonical DropdownMenu primitive, built on the UI SDK's menu (`@ui-sdk/vue/menu`): a trigger opens a panel of
 * choices (items, groups, labels, separators and nested submenus from `@/stock-components/primitives/Menu`). The SDK
 * owns the open state, focus, arrow keys, typeahead and the diagonal pointer path into a submenu. What stays ours is the look (menuStyles.ts).
 *
 * API:
 *   #trigger slot — the element that opens the menu (a button or a Button); it keeps its own look.
 *   default slot  — the menu's content: MenuItem/MenuSeparator/MenuGroup/MenuLabel/MenuSub/...
 *   v-model:open  — optional two-way open state; uncontrolled when not bound.
 *   align / side / sideOffset — where the panel sits against the trigger.
 *
 * For the "Actions" menu of a row, prefer the ActionMenu preset.
 */
import type { PropType, VNode } from 'vue';
import { computed, ref, useSlots } from 'vue';
import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/vue/menu';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';

import { menuPanelBaseClass, menuPanelRootExtraClass, menuPanelHeightClass, menuPanelOriginClass } from '@/stock-components/primitives/Menu';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';

type DropdownMenuSide = 'top' | 'right' | 'bottom' | 'left';
type DropdownMenuAlign = 'start' | 'center' | 'end';

const props = defineProps({
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    side: {
        type: String as PropType<DropdownMenuSide>,
        default: 'bottom',
    },
    align: {
        type: String as PropType<DropdownMenuAlign>,
        default: 'start',
    },
    sideOffset: {
        type: Number,
        default: 4,
    },
    contentClass: {
        type: String,
        default: undefined,
    },
});

const model = defineModel<boolean | undefined>('open');
const slots = useSlots();

// Open when the page says so; otherwise the menu keeps its own state.
const ownOpen = ref(false);
const isOpen = computed(() => model.value ?? ownOpen.value);

function onOpenChange(open: boolean): void {
    ownOpen.value = open;
    model.value = open;
}

const triggerElement = ref<Element | null>(null);

function renderTrigger(sdkProps: Record<string, unknown>): VNode | null {
    return cloneSdkTrigger(slots.trigger?.() ?? [], sdkProps, {}, element => (triggerElement.value = element));
}

// A component of its own with one identity for the life of this one: a new object each render would make Vue mount the trigger afresh every time, losing its focus.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

const container = computed(() => overlayContainer(triggerElement.value, props.componentEnvironment));

const contentClasses = computed(() =>
    cn(
        menuPanelBaseClass,
        menuPanelRootExtraClass,
        menuPanelHeightClass('--available-height'),
        menuPanelOriginClass('--transform-origin'),
        props.contentClass,
    ),
);
</script>

<template>
    <Menu :open="isOpen" @open-change="onOpenChange">
        <MenuTrigger v-if="$slots.trigger">
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </MenuTrigger>

        <MenuContent inline :container="container" :side="props.side" :align="props.align" :sideOffset="props.sideOffset" :class="contentClasses">
            <slot />
        </MenuContent>
    </Menu>
</template>
