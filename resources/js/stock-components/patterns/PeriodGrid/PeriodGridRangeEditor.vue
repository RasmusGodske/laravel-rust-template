<script setup lang="ts" generic="V">
/**
 * PeriodGridRangeEditor — the value editor, internal to PeriodGrid: one value
 * for a range of a row's buckets.
 *
 * The input is prefilled with the value of the bucket it opened on and never
 * accepts text the page's parser rejects: Set value (and Enter) stays disabled,
 * and the parser's message shows under the input. From and Until list the row's
 * buckets; "Replaces N later values" warns when the range swallows values that
 * start later. Clear (shown only when something is stored in the range) clears
 * it to no value. Every edit becomes a change through the grid's editing state.
 */
import type { PropType } from 'vue';
import { computed, inject, useId } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Select } from '@/stock-components/primitives/Select';
import { TextInput } from '@/stock-components/primitives/TextInput';
import {
    periodGridEditorActions,
    periodGridEditorField,
    periodGridEditorFieldLabel,
    periodGridEditorNote,
    periodGridEditorProblem,
    periodGridEditorRange,
    periodGridEditorRangeFields,
    periodGridNumberInput,
} from './periodGrid.styles';
import {
    periodGridBucketOf,
    periodGridChangedWithin,
    periodGridFromOptions,
    periodGridRangeValues,
    periodGridReplacedCount,
    periodGridStoredWithin,
    periodGridUntilOptions,
    periodGridValuesOver,
    setPeriodGridRangeEnd,
    setPeriodGridRangeStart,
    type PeriodGridValueParser,
} from './periodGridEditing';
import { periodGridBucketLabel } from './periodGridText';
import PeriodGridEditorPopover from './PeriodGridEditorPopover.vue';
import { periodGridEditingKey, type PeriodGridEditing } from './usePeriodGridEditing';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    parseValue: {
        type: Function as PropType<PeriodGridValueParser<V>>,
        required: true,
    },
});
const t = useTranslate(() => props.componentEnvironment);


const editing = inject(periodGridEditingKey) as PeriodGridEditing<V> | undefined;

if (!editing) {
    throw new Error('PeriodGridRangeEditor renders only inside a PeriodGrid');
}

const id = useId();

const state = computed(() => {
    const open = editing.editor.value;

    return open?.kind === 'range' ? open : null;
});

const row = computed(() => (state.value ? editing.row(state.value.rowKey) : undefined));
const saved = computed(() => (state.value ? editing.savedRow(state.value.rowKey) : undefined));
const buckets = computed(() => (state.value ? editing.buckets(state.value.rowKey) : []));

const parsed = computed(() => {
    const text = state.value?.text.trim() ?? '';

    return text === '' || !row.value ? null : props.parseValue(text, row.value);
});

const problem = computed(() => (parsed.value && !parsed.value.ok ? parsed.value.message : null));

const was = computed(() => {
    if (!state.value || !saved.value || !periodGridChangedWithin(editing.rowChanges(state.value.rowKey), state.value.range)) {
        return null;
    }

    return `Was ${periodGridValuesOver(saved.value.periods, state.value.range, editing.format)}`;
});

const replaced = computed(() => (state.value && row.value ? periodGridReplacedCount(row.value.periods, state.value.range) : 0));

const values = computed(() => (state.value ? periodGridRangeValues(state.value.range) : { from: '', until: '' }));

const backTo = computed(() => {
    const first = state.value?.range.first_day;
    const bucket = first ? buckets.value[periodGridBucketOf(buckets.value, first)] : buckets.value[0];

    return bucket ? periodGridBucketLabel(bucket) : '';
});

function setFrom(value: string | number | null): void {
    if (state.value && typeof value === 'string') {
        editing!.setRange(setPeriodGridRangeStart(state.value.range, buckets.value, value));
    }
}

function setUntil(value: string | number | null): void {
    if (state.value && typeof value === 'string') {
        editing!.setRange(setPeriodGridRangeEnd(state.value.range, value));
    }
}

function setValue(): void {
    if (state.value && parsed.value?.ok) {
        editing!.commit(state.value.rowKey, [{ ...state.value.range, value: parsed.value.value }]);
    }
}

function clear(): void {
    if (state.value) {
        editing!.commit(state.value.rowKey, [{ ...state.value.range, value: null }]);
    }
}
</script>

<template>
    <PeriodGridEditorPopover
        :componentEnvironment="componentEnvironment"
        v-if="state && row"
        :title="row.label ?? row.key"
        :was="was"
        :range="state.range"
        :backTo="backTo"
        :panelClass="periodGridEditorRange"
    >
        <TextInput
            :modelValue="state.text"
            :aria-label="t('stock-period-grid-range-editor-value')"
            :invalid="problem !== null"
            :aria-describedby="problem ? `${id}-problem` : undefined"
            :inputmode="row.input === 'number' ? 'decimal' : undefined"
            :class="row.input === 'number' ? periodGridNumberInput : undefined"
            @update:modelValue="editing.setText(String($event ?? ''))"
            @keydown.enter.prevent="setValue"
        />
        <p v-if="problem" :id="`${id}-problem`" :class="periodGridEditorProblem">
            {{ problem }}
        </p>
        <div :class="periodGridEditorRangeFields">
            <div :class="periodGridEditorField">
                <label :for="`${id}-from`" :class="periodGridEditorFieldLabel">{{ t('stock-period-grid-range-editor-from') }}</label>
                <Select
                    :componentEnvironment="componentEnvironment"
                    :id="`${id}-from`"
                    :modelValue="values.from"
                    :options="periodGridFromOptions(buckets)"
                    @update:modelValue="setFrom"
                />
            </div>
            <div :class="periodGridEditorField">
                <label :for="`${id}-until`" :class="periodGridEditorFieldLabel">{{ t('stock-period-grid-range-editor-until') }}</label>
                <Select
                    :componentEnvironment="componentEnvironment"
                    :id="`${id}-until`"
                    :modelValue="values.until"
                    :options="periodGridUntilOptions(buckets, state.range.first_day)"
                    @update:modelValue="setUntil"
                />
            </div>
        </div>
        <span v-if="replaced > 0" :class="periodGridEditorNote"> {{ t('stock-period-grid-range-editor-replaces', { count: replaced }) }} </span>
        <div :class="periodGridEditorActions">
            <Button size="sm" :disabled="!parsed?.ok" @click="setValue"> {{ t('stock-period-grid-range-editor-set-value') }} </Button>
            <Button v-if="periodGridStoredWithin(row.periods, state.range)" variant="ghost" size="sm" @click="clear"> {{ t('stock-period-grid-range-editor-clear') }} </Button>
        </div>
    </PeriodGridEditorPopover>
</template>
