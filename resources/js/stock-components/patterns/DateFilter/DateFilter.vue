<script setup lang="ts">
/**
 * Canonical DateFilter pattern — a date predicate filter, built on the
 * FilterTrigger shell.
 *
 * Operator model: Before / After / Between / On / Not on, plus the canonical
 * DateInput (calendar popover). Value is a `DatePredicate` of `YYYY-MM-DD`
 * strings; a `null` model means no filter is set.
 */
import { computed, ref, watch } from 'vue';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { DateInput } from '@/stock-components/primitives/DateInput';
import { ScalarOperatorMenu } from '@/stock-components/patterns/NumberFilter';
import {
    scalarBody,
    scalarControls,
    scalarDateStack,
    scalarFieldLabel,
    scalarFooter,
    scalarFooterNote,
    scalarFooterClear,
} from '@/stock-components/patterns/NumberFilter';
import { DATE_OPERATORS, type DateOperator, type DatePredicate } from './date-filter.types';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        label: string;
        testid: string;
        placeholder?: string;
        disabled?: boolean;
        contentClass?: string;
        /** A short note in the panel's footer about what the date is ("Invoice date"); none by default. */
        note?: string;
    }>(),
    { placeholder: 'Any', disabled: false, contentClass: 'w-72', note: undefined },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<DatePredicate | null>({ default: null });

const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [value: DatePredicate | null];
}>();

const operator = ref<DateOperator>('after');
const value1 = ref<string | null>(null);
const value2 = ref<string | null>(null);

watch(
    modelValue,
    v => {
        if (v) {
            operator.value = v.operator;
            value1.value = v.value;
            value2.value = v.value2;
        }
    },
    { immediate: true },
);

const isBetween = computed(() => operator.value === 'between');

function commit(): unknown {
    const hasValue = isBetween.value ? Boolean(value1.value) && Boolean(value2.value) : Boolean(value1.value);
    modelValue.value = hasValue ? { operator: operator.value, value: value1.value, value2: isBetween.value ? value2.value : null } : null;

    return emit('change', modelValue.value);
}

function pickOperator(op: DateOperator): unknown {
    operator.value = op;

    return commit();
}

function clear(): unknown {
    operator.value = 'after';
    value1.value = null;
    value2.value = null;
    modelValue.value = null;

    return emit('change', null);
}

const active = computed(() => modelValue.value != null);

const locale = useDesignSystemLocale();

function fmt(v: string | null): string {
    if (!v) return '';
    return new Date(`${v}T00:00:00`).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

const summary = computed(() => {
    const v = modelValue.value;
    if (!v) return undefined;
    switch (v.operator) {
        case 'before':
            return `before ${fmt(v.value)}`;
        case 'after':
            return `after ${fmt(v.value)}`;
        case 'on':
            return `on ${fmt(v.value)}`;
        case 'noton':
            return `not ${fmt(v.value)}`;
        case 'between':
            return `${fmt(v.value)} – ${fmt(v.value2)}`;
        default:
            return undefined;
    }
});
</script>

<template>
    <FilterTrigger
        :componentEnvironment="componentEnvironment"
        v-model:open="open"
        :label="label"
        :summary="summary"
        :placeholder="placeholder"
        :active="active"
        :disabled="disabled"
        :testid="testid"
        :contentClass="contentClass"
        @clear="clear"
    >
        <div :class="scalarBody">
            <div :class="scalarControls">
                <ScalarOperatorMenu
                    :componentEnvironment="componentEnvironment"
                    :modelValue="operator"
                    :options="DATE_OPERATORS"
                    :testid="`${testid}--operator`"
                    @change="pickOperator"
                />

                <div v-if="isBetween" :class="scalarDateStack">
                    <span :class="scalarFieldLabel">{{ t('stock-date-filter-from') }}</span>
                    <DateInput
                        :componentEnvironment="componentEnvironment"
                        :modelValue="value1"
                        fullWidth
                        ariaLabel="From date"
                        :triggerDataTestId="`${testid}--from`"
                        @change="
                            (chosen: string | null) => {
                                value1 = chosen;
                                return commit();
                            }
                        "
                    />
                    <span :class="scalarFieldLabel">{{ t('stock-date-filter-to') }}</span>
                    <DateInput
                        :componentEnvironment="componentEnvironment"
                        :modelValue="value2"
                        fullWidth
                        ariaLabel="To date"
                        :triggerDataTestId="`${testid}--to`"
                        @change="
                            (chosen: string | null) => {
                                value2 = chosen;
                                return commit();
                            }
                        "
                    />
                </div>
                <DateInput
                    :componentEnvironment="componentEnvironment"
                    v-else
                    :modelValue="value1"
                    fullWidth
                    :ariaLabel="label"
                    :triggerDataTestId="`${testid}--value`"
                    @change="
                        (chosen: string | null) => {
                            value1 = chosen;
                            return commit();
                        }
                    "
                />
            </div>

            <div :class="scalarFooter">
                <span v-if="note" :class="scalarFooterNote">{{ note }}</span>
                <FilterAction :class="scalarFooterClear" :data-testid="`${testid}--clear-all`" @click="clear">{{ t('stock-date-filter-clear') }}</FilterAction>
            </div>
        </div>
    </FilterTrigger>
</template>
