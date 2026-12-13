<script setup lang="ts">
/**
 * Slots: default = the label; `#icon` = the leading icon (no icon-name registry).
 */
import type { HTMLAttributes, PropType } from 'vue';
import { useAttrs } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { SidebarMenuButton, SidebarMenuItem } from '@/stock-components/ui/sidebar';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

defineOptions({ inheritAttrs: false });

defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /**
     * Tooltip label shown when the sidebar is collapsed to the icon rail. Pass the
     * action's label so the collapsed rail stays usable.
     */
    tooltip: {
        type: String,
        default: undefined,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const emit = defineEmits<{
    click: [event: MouseEvent];
}>();

/** The wrapper's handler; a prop holds a list of them when a parent merges its own listener in. */

const attrs = useAttrs();

// A parent's own click listener merged onto the row (a trigger cloning its props) runs after the wrapper's handler: merged into
// the SDK button's own `onClick` it would make that a list the SDK cannot call. Read when used: `attrs` is not reactive.
const passthroughAttrs = (): Record<string, unknown> => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'onClick'));

function pressRow(event: MouseEvent): void {
    emit('click', event);
}
</script>

<template>
    <SidebarMenuItem>
        <SidebarMenuButton :componentEnvironment="componentEnvironment" asChild :tooltip="tooltip" :class="$props.class">
            <SdkButton v-bind="{ ...passthroughAttrs() }" :onClick="pressRow">
                <slot name="icon" />
                <span class="inline-block align-middle"><slot /></span>
            </SdkButton>
        </SidebarMenuButton>
    </SidebarMenuItem>
</template>
