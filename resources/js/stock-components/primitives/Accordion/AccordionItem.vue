<script setup lang="ts">
/**
 * AccordionItem — one collapsible section within an Accordion.
 *
 * Wraps the UI SDK's AccordionItem. Renders a hairline top-border divider on every
 * item except the first (`border-t border-border first:border-t-0`), creating
 * the cohesive-list look of the bordered card.
 *
 * Props:
 *   - `value` (required) — unique string key; the accordion's value holds it while the section is open.
 */
import type { HTMLAttributes } from 'vue';
import { AccordionItem } from '@ui-sdk/vue/accordion';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps<{
    value: string;
    disabled?: boolean;
    class?: HTMLAttributes['class'];
}>();
</script>

<template>
    <AccordionItem
        data-slot="accordion-item"
        :value="props.value"
        :disabled="props.disabled"
        :data-value="props.value"
        :class="cn('border-t border-border first:border-t-0', props.class)"
    >
        <slot />
    </AccordionItem>
</template>
