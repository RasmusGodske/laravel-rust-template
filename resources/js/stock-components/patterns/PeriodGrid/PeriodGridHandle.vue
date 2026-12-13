<script setup lang="ts">
import type { PropType } from 'vue';
import { computed, inject } from 'vue';
import { periodGridEditingKey } from './usePeriodGridEditing';

const props = defineProps({
    /** Which end of the covered buckets it moves. */
    side: { type: String as PropType<'start' | 'end'>, required: true },
});

const editing = inject(periodGridEditingKey);

if (!editing) {
    throw new Error('PeriodGridHandle renders only inside a PeriodGrid');
}

const name = computed(() => (props.side === 'start' ? 'Drag to change the start' : 'Drag to change the end'));
</script>

<template>
    <button type="button" tabindex="-1" :title="name" :aria-label="name" @pointerdown="editing.handlePointerDown(side, $event)" />
</template>
