<script setup lang="ts">
/**
 * AccordionContent — the expandable panel body of an AccordionItem.
 */
import type { HTMLAttributes } from 'vue';
import { AccordionPanel } from '@ui-sdk/vue/accordion';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps<{ class?: HTMLAttributes['class'] }>();
</script>

<template>
    <AccordionPanel
        class="overflow-hidden text-sm data-[closed]:animate-accordion-up data-[open]:animate-accordion-down"
        style="--reka-accordion-content-height: var(--accordion-panel-height)"
    >
        <div :class="cn('px-4 pb-4', props.class)">
            <slot />
        </div>
    </AccordionPanel>
</template>
