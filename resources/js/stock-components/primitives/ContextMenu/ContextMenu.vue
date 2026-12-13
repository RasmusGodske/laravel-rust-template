<script setup lang="ts">
/**
 * Canonical ContextMenu primitive, built on the UI SDK's menu (`@ui-sdk/vue/menu`): right-click (or a long press on
 * touch) anywhere in the trigger region opens a panel of choices at the cursor and suppresses the browser's own
 * menu. The panel is made of the shared items from `@/stock-components/primitives/Menu`, the same as DropdownMenu.
 *
 * Differences from DropdownMenu: no `v-model:open` (opening one IS the right-click, so there is no way to open it
 * from code), no `side` / `align` / `sideOffset` (the panel sits at the cursor, not beside the trigger).
 *
 *   <ContextMenu>
 *     <template #trigger><tr>…</tr></template>
 *     <MenuItem>Edit</MenuItem>
 *     <MenuItem intent="destructive">Delete</MenuItem>
 *   </ContextMenu>
 */
import type { PropType, VNode } from 'vue';
import { computed, ref, useSlots } from 'vue';
import { Menu, MenuContent, MenuContextTrigger } from '@ui-sdk/vue/menu';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';

import { menuPanelBaseClass, menuPanelRootExtraClass, menuPanelHeightClass } from '@/stock-components/primitives/Menu';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';

const props = defineProps({
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    contentClass: {
        type: String,
        default: undefined,
    },
});

const emit = defineEmits<{
    'update:open': [open: boolean];
}>();

const slots = useSlots();

// The menu is open when the SDK says so: kept here.
const isOpen = ref(false);
function onOpenChange(open: boolean): void {
    isOpen.value = open;
    emit('update:open', open);
}

const triggerElement = ref<Element | null>(null);

function renderTrigger(sdkProps: Record<string, unknown>): VNode | null {
    return cloneSdkTrigger(slots.trigger?.() ?? [], sdkProps, {}, element => (triggerElement.value = element));
}

// A component of its own with one identity for the life of this one: a new object each render would make Vue mount the trigger afresh every time, losing its focus.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

const container = computed(() => overlayContainer(triggerElement.value, props.componentEnvironment));

const contentClasses = computed(() =>
    cn(menuPanelBaseClass, menuPanelRootExtraClass, menuPanelHeightClass('--available-height'), props.contentClass),
);
</script>

<template>
    <Menu :open="isOpen" @open-change="onOpenChange">
        <MenuContextTrigger>
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </MenuContextTrigger>

        <MenuContent inline :container="container" :class="contentClasses">
            <slot />
        </MenuContent>
    </Menu>
</template>
