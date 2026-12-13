<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { ButtonHTMLAttributes, HTMLAttributes, PropType } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { cn } from '@/stock-components/lib/cn';
import { callListeners } from '@/stock-components/lib/pageClickHandlers';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    type: {
        type: String as PropType<ButtonHTMLAttributes['type']>,
        default: 'button',
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    /** The classes that draw it. This component has no look of its own: whatever should look like a button is a Button. */
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const attrs = useAttrs();
const passthroughAttrs = (): Record<string, unknown> => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'onClick'));
const handleClick = (event: MouseEvent): unknown => callListeners(attrs.onClick, event);

const classes = computed(() => cn(props.class));
</script>

<template>
    <SdkButton :type="type" :disabled="disabled ? true : undefined" :class="classes" :onClick="handleClick" v-bind="passthroughAttrs()">
        <slot />
    </SdkButton>
</template>
