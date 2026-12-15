<script setup lang="ts">
/**
 * Canonical DateTimeFilter pattern — a date+time predicate filter, built on the
 * FilterTrigger shell.
 *
 * Identical operator model to DateFilter (Before / After / Between / On / Not
 * on), but each value carries a time of day via the canonical DateTimeInput.
 * Value is a `DatePredicate` of `YYYY-MM-DDTHH:mm` strings; `null` = no filter.
 * It is its own component (not a DateFilter mode) because the value holds more.
 */
import { computed, ref, watch } from 'vue';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { DateTimeInput } from '@/stock-components/primitives/DateTimeInput';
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
import { DATE_OPERATORS, type DateOperator, type DatePredicate } from '@/stock-components/patterns/DateFilter';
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
    }>(),
    { placeholder: 'Any', disabled: false, contentClass: 'w-80' },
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
    return new Date(v).toLocaleString(locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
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
                    <span :class="scalarFieldLabel">{{ t('stock-date-time-filter-from') }}</span>
                    <DateTimeInput
                        :componentEnvironment="componentEnvironment"
                        :modelValue="value1"
                        fullWidth
                        ariaLabel="From date and time"
                        :triggerDataTestId="`${testid}--from`"
                        @change="
                            (chosen: string | null) => {
                                value1 = chosen;
                                return commit();
                            }
                        "
                    />
                    <span :class="scalarFieldLabel">{{ t('stock-date-time-filter-to') }}</span>
                    <DateTimeInput
                        :componentEnvironment="componentEnvironment"
                        :modelValue="value2"
                        fullWidth
                        ariaLabel="To date and time"
                        :triggerDataTestId="`${testid}--to`"
                        @change="
                            (chosen: string | null) => {
                                value2 = chosen;
                                return commit();
                            }
                        "
                    />
                </div>
                <DateTimeInput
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
                <span :class="scalarFooterNote">{{ t('stock-date-time-filter-date-time-of-day') }}</span>
                <FilterAction :class="scalarFooterClear" :data-testid="`${testid}--clear-all`" @click="clear">{{ t('stock-date-time-filter-clear') }}</FilterAction>
            </div>
        </div>
    </FilterTrigger>
</template>
