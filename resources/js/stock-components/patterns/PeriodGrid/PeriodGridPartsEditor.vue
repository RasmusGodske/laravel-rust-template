<script setup lang="ts" generic="V">
/**
 * PeriodGridPartsEditor — the several-values editor, internal to PeriodGrid:
 * opened on a bucket that holds more than one value (or a value and a gap).
 *
 * One line per part ("1–14 Apr" and its value, empty for no value); Apply writes
 * the parts whose text became another value and stays disabled until one did,
 * or while any text isn't a value. "Whole month" offers one button per distinct
 * value, which makes the whole bucket that value at once.
 */
import type { PropType } from 'vue';
import { computed, inject, useId } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import {
    periodGridEditorActions,
    periodGridEditorFieldLabel,
    periodGridEditorPart,
    periodGridEditorPartList,
    periodGridEditorPartRange,
    periodGridEditorParts,
    periodGridEditorProblem,
    periodGridEditorPush,
    periodGridNumberInput,
} from './periodGrid.styles';
import {
    periodGridChangedWithin,
    periodGridPartEdits,
    periodGridPartValues,
    periodGridValuesOver,
    periodGridWholeBucketLabel,
    type PeriodGridValueParser,
} from './periodGridEditing';
import { periodGridBucketLabel, periodGridPartRangeText } from './periodGridText';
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
    throw new Error('PeriodGridPartsEditor renders only inside a PeriodGrid');
}

const id = useId();

const state = computed(() => {
    const open = editing.editor.value;

    return open?.kind === 'parts' ? open : null;
});

const row = computed(() => (state.value ? editing.row(state.value.rowKey) : undefined));

const bucketLabel = computed(() => (state.value ? periodGridBucketLabel(state.value.bucket) : ''));

const result = computed(() =>
    state.value && row.value ? periodGridPartEdits(state.value.drafts, text => props.parseValue(text, row.value!)) : { edits: [], problems: [] },
);

const canApply = computed(() => result.value.edits.length > 0 && result.value.problems.every(problem => problem === null));

const was = computed(() => {
    const saved = state.value ? editing.savedRow(state.value.rowKey) : undefined;

    if (!state.value || !saved || !periodGridChangedWithin(editing.rowChanges(state.value.rowKey), state.value.bucket)) {
        return null;
    }

    return `Was ${periodGridValuesOver(saved.periods, state.value.bucket, editing.format)}`;
});

const wholeValues = computed(() => (state.value ? periodGridPartValues(state.value.drafts.map(draft => draft.part)) : []));

function apply(): void {
    if (state.value && canApply.value) {
        editing!.commit(state.value.rowKey, result.value.edits);
    }
}

function makeWhole(value: V): void {
    if (state.value) {
        const { first_day, last_day } = state.value.bucket;
        editing!.commit(state.value.rowKey, [{ first_day, last_day, value }]);
    }
}
</script>

<template>
    <PeriodGridEditorPopover
        :componentEnvironment="componentEnvironment"
        v-if="state && row"
        :title="`${row.label ?? row.key} · ${bucketLabel}`"
        :was="was"
        :range="state.bucket"
        :backTo="bucketLabel"
        :panelClass="periodGridEditorParts"
    >
        <ul :class="periodGridEditorPartList" :aria-label="t('stock-period-grid-parts-editor-values-in-the-bucket')">
            <li v-for="(draft, i) in state.drafts" :key="draft.part.first_day" :class="periodGridEditorPart">
                <label :for="`${id}-${i}`" :class="periodGridEditorPartRange">
                    {{ periodGridPartRangeText(draft.part.first_day, draft.part.last_day) }}
                </label>
                <TextInput
                    :id="`${id}-${i}`"
                    :modelValue="draft.text"
                    :invalid="result.problems[i] != null"
                    :aria-describedby="result.problems[i] ? `${id}-${i}-problem` : undefined"
                    :inputmode="row.input === 'number' ? 'decimal' : undefined"
                    :class="row.input === 'number' ? periodGridNumberInput : undefined"
                    @update:modelValue="editing.setDraft(i, String($event ?? ''))"
                    @keydown.enter.prevent="apply"
                />
                <p v-if="result.problems[i]" :id="`${id}-${i}-problem`" :class="periodGridEditorProblem">
                    {{ result.problems[i] }}
                </p>
            </li>
        </ul>
        <div :class="periodGridEditorActions">
            <span :class="periodGridEditorFieldLabel">{{ periodGridWholeBucketLabel(row.recurrence) }}</span>
            <Button
                v-for="value in wholeValues"
                :key="String(value)"
                variant="outline"
                size="sm"
                :aria-label="`${periodGridWholeBucketLabel(row.recurrence)}: ${editing.format(value)}`"
                @click="makeWhole(value)"
            >
                {{ editing.format(value) }}
            </Button>
            <Button size="sm" :class="periodGridEditorPush" :disabled="!canApply" @click="apply"> {{ t('stock-period-grid-parts-editor-apply') }} </Button>
        </div>
    </PeriodGridEditorPopover>
</template>
