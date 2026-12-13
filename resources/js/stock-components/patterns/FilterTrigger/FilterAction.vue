<script setup lang="ts">
import type { PropType } from 'vue';
import { useAttrs } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';

defineOptions({ inheritAttrs: false });

defineProps({
    /** The element it is: a button, or a span that acts as one (inside another button). */
    as: { type: String as PropType<'button' | 'span'>, default: 'button' },
});

const emit = defineEmits<{
    click: [event: MouseEvent, details?: unknown];
}>();

/** What a handler looks like; a prop holds a list of them when a parent merges its own listener in. */

const attrs = useAttrs();

// A parent's own click listener merged onto this (a trigger cloning its props) runs after the filter's handler, as on Button.
const passthroughAttrs = (): Record<string, unknown> => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'onClick'));

function handleClick(event: MouseEvent, details?: unknown): void {
    emit('click', event, details);
}
</script>

<template>
    <SdkButton v-if="as === 'span'" :onClick="handleClick" v-bind="{ ...passthroughAttrs() }">
        <template #render="{ props: sdkProps }">
            <span v-bind="sdkProps"><slot /></span>
        </template>
    </SdkButton>
    <SdkButton v-else type="button" :onClick="handleClick" v-bind="{ ...passthroughAttrs() }">
        <slot />
    </SdkButton>
</template>
