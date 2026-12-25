<script setup lang="ts">
/**
 * When — a moment as the reader reads it: "3 minutes ago" for the last week, then the date, in the viewer's language and time zone, with the exact local
 * time as the element's title (hover, or long-press on a phone) and the machine value in `datetime` for tools.
 *
 * Closest existing: `formatWhen`, which is the text only; When is the element a table cell or a line puts in, so the exact time is never lost. Nothing on a
 * page shows a raw timestamp: a moment is `formatWhen` in a string or `When` in a template.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { formatExact, formatWhen, parseServerTime } from '@/stock-components/lib/formatWhen';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const props = defineProps({
    /** The server's timestamp. */
    value: { type: String, required: true },
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
});

const text = computed(() => formatWhen(props.value, props.componentEnvironment));
const exact = computed(() => formatExact(props.value, props.componentEnvironment));
const machine = computed(() => parseServerTime(props.value)?.toISOString());
</script>

<template>
    <time v-if="text !== ''" :datetime="machine" :title="exact" tabindex="0" class="cursor-default">{{ text }}</time>
</template>
