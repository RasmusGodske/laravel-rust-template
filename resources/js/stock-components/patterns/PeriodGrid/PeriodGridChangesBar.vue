<script setup lang="ts">
/**
 * PeriodGridChangesBar — the toolbar's changes bar, internal to PeriodGrid,
 * shown once there is an unsaved change: step through the changes ("N changes",
 * "Change i of N"), show the saved or the edited values (Before / After), Copy
 * link, Discard, and Review & save.
 */
import { computed, inject } from 'vue';
import { Check, ChevronLeft, ChevronRight, Link } from 'lucide-vue-next';
import { Badge } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { SegmentedControl } from '@/stock-components/primitives/SegmentedControl';
import { periodGridChangesBar, periodGridStepper } from './periodGrid.styles';
import { periodGridEditingKey } from './usePeriodGridEditing';

const emit = defineEmits<{
    review: [];
}>();

const editing = inject(periodGridEditingKey);

if (!editing) {
    throw new Error('PeriodGridChangesBar renders only inside a PeriodGrid');
}

const VIEW_OPTIONS: { value: 'before' | 'after'; label: string }[] = [
    { value: 'before', label: 'Before' },
    { value: 'after', label: 'After' },
];

const count = computed(() => editing.changes.value.length);

const label = computed(() => {
    const step = editing.step.value;

    return step ? `Change ${step.position + 1} of ${count.value}` : `${count.value} change${count.value === 1 ? '' : 's'}`;
});
</script>

<template>
    <div :class="periodGridChangesBar" role="group" aria-label="Unsaved changes">
        <div :class="periodGridStepper">
            <Button variant="ghost" size="icon-sm" aria-label="Previous change" @click="editing.stepBy(-1)">
                <ChevronLeft aria-hidden="true" />
            </Button>
            <Badge intent="warning" aria-live="polite">
                {{ label }}
            </Badge>
            <Button variant="ghost" size="icon-sm" aria-label="Next change" @click="editing.stepBy(1)">
                <ChevronRight aria-hidden="true" />
            </Button>
        </div>
        <SegmentedControl v-model="editing.showing.value" size="sm" ariaLabel="Show values" :options="VIEW_OPTIONS" />
        <Button variant="ghost" size="sm" @click="editing.copyLink()">
            <Check v-if="editing.copied.value" aria-hidden="true" />
            <Link v-else aria-hidden="true" />
            {{ editing.copied.value ? 'Link copied' : 'Copy link' }}
        </Button>
        <Button variant="outline" size="sm" @click="editing.discard()"> Discard </Button>
        <Button size="sm" @click="emit('review')"> Review &amp; save </Button>
    </div>
</template>
