<script setup lang="ts">
/**
 * The trigger at the end of EntityFrame's tab bar: reads "More", or the active
 * tab's label (with the active underline) when that tab is the one hidden in
 * the menu. Internal to EntityFrame, which also renders hidden copies of it to
 * measure how wide it will be.
 */
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { horizontalNavOptionActive, horizontalNavOptionBase, horizontalNavOptionInactive } from '@/stock-components/primitives/HorizontalNavigation';

defineProps({
    label: { type: String, required: true },
    active: { type: Boolean, default: false },
});
</script>

<template>
    <button
        type="button"
        :aria-current="active ? 'true' : undefined"
        :class="cn(horizontalNavOptionBase, 'shrink-0 whitespace-nowrap', active ? horizontalNavOptionActive : horizontalNavOptionInactive)"
    >
        {{ label }}
        <ChevronDown aria-hidden="true" class="size-4" />
    </button>
</template>
