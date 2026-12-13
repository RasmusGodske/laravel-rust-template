<script setup lang="ts">
/**
 * AccordionTrigger — the clickable row header for an AccordionItem.
 *
 * Wraps the UI SDK's AccordionHeader + AccordionTrigger. The default slot carries
 * the section label; a ChevronDown icon is auto-appended on the right and
 * rotates 180° when the item is open.
 *
 * No `title`/`description` props — text inside the `<button>` pollutes the
 * accessible name. Rich labels go inside the default slot.
 */
import type { HTMLAttributes } from 'vue';
import { AccordionHeader, AccordionTrigger } from '@ui-sdk/vue/accordion';
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps<{ class?: HTMLAttributes['class'] }>();
</script>

<template>
    <AccordionHeader class="flex">
        <AccordionTrigger
            v-slot="{ state }"
            :class="
                cn(
                    'group flex flex-1 items-center justify-between px-4 py-4 text-sm font-medium text-foreground',
                    'transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    'disabled:pointer-events-none disabled:opacity-50',
                    props.class,
                )
            "
        >
            <slot />
            <ChevronDown
                aria-hidden="true"
                :class="cn('size-4 shrink-0 text-muted-foreground transition-transform duration-200', state.open && 'rotate-180')"
            />
        </AccordionTrigger>
    </AccordionHeader>
</template>
