<script setup lang="ts">
/**
 * Canonical Accordion primitive — a group of mutually-aware expandable sections.
 *
 * Built on the UI SDK's Accordion (`@ui-sdk/vue/accordion`). The `multiple` prop selects between single-open
 * (default, closable — can reach all-collapsed) and many-open behaviour. `v-model` and `defaultValue` take the
 * open section's value (a string) in single mode and a list of values with `multiple`.
 *
 * Visual: one bordered card, hairline-divided rows — `border border-border
 * rounded-lg bg-card`; items separated by `border-t border-border` on each
 * AccordionItem (except the first, handled by AccordionItem itself).
 *
 * No business knowledge; no imports from Modules/.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { computed } from 'vue';
import { Accordion as SdkAccordion } from '@ui-sdk/vue/accordion';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps({
    /** The open section's value (a list with `multiple`). Leave it out for an accordion that keeps its own state. */
    modelValue: { type: [String, Array] as PropType<string | string[]>, default: undefined },
    /** The section or sections open to begin with, when the accordion keeps its own state. */
    defaultValue: { type: [String, Array] as PropType<string | string[]>, default: undefined },
    /**
     * When true, multiple items can be open at once.
     * When false (default), only one item is open; closing the open item
     * reaches all-collapsed.
     */
    multiple: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const emit = defineEmits<{
    'update:modelValue': [value: string | string[]];
}>();

const asList = (value: string | string[] | undefined): string[] | undefined =>
    value === undefined ? undefined : Array.isArray(value) ? value : [value];
const openValues = computed(() => asList(props.modelValue));
const startValues = computed(() => asList(props.defaultValue));

function onValueChange(values: string[]): void {
    emit('update:modelValue', props.multiple ? values : (values[0] ?? ''));
}
</script>

<template>
    <SdkAccordion
        data-slot="accordion"
        :value="openValues"
        :defaultValue="startValues"
        :multiple="multiple"
        :collapsible="!multiple"
        :disabled="disabled"
        :class="cn('border border-border rounded-lg bg-card', props.class)"
        @value-change="onValueChange"
    >
        <slot />
    </SdkAccordion>
</template>
