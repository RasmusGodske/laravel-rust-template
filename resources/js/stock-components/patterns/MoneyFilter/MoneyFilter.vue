<script setup lang="ts">
/**
 * Canonical MoneyFilter pattern — a numeric predicate filter with a currency,
 * built on the FilterTrigger shell.
 *
 * Same operator model as NumberFilter (Above / Below / Between / Equals / Not
 * equals), plus an inline currency picker. The chosen currency is part of the
 * value (`MoneyPredicate`), so the summary reads "> 1,000 DKK". A `null` model
 * means no filter is set.
 */
import { computed, ref, watch } from 'vue';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { ScalarOperatorMenu } from '@/stock-components/patterns/NumberFilter';
import {
    scalarBody,
    scalarControls,
    scalarBetween,
    scalarDash,
    scalarFooter,
    scalarFooterNote,
    scalarFooterClear,
} from '@/stock-components/patterns/NumberFilter';
import { NUMBER_OPERATORS, type NumberOperator } from '@/stock-components/patterns/NumberFilter';
import type { MoneyPredicate } from './money-filter.types';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        label: string;
        testid: string;
        currencies: string[];
        defaultCurrency?: string;
        placeholder?: string;
        disabled?: boolean;
        precision?: number;
        contentClass?: string;
    }>(),
    { defaultCurrency: undefined, placeholder: 'Any', disabled: false, precision: 0, contentClass: 'w-80' },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<MoneyPredicate | null>({ default: null });

const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [value: MoneyPredicate | null];
}>();

const operator = ref<NumberOperator>('gt');
const value1 = ref<number | null>(null);
const value2 = ref<number | null>(null);
const currency = ref<string>(props.defaultCurrency ?? props.currencies[0] ?? '');

watch(
    modelValue,
    v => {
        if (v) {
            operator.value = v.operator;
            value1.value = v.value;
            value2.value = v.value2;
            currency.value = v.currency;
        }
    },
    { immediate: true },
);

const isBetween = computed(() => operator.value === 'between');

function commit(): unknown {
    const hasValue = isBetween.value ? value1.value != null && value2.value != null : value1.value != null;
    modelValue.value = hasValue
        ? {
              operator: operator.value,
              value: value1.value,
              value2: isBetween.value ? value2.value : null,
              currency: currency.value,
          }
        : null;

    return emit('change', modelValue.value);
}

function pickOperator(op: NumberOperator): unknown {
    operator.value = op;

    return commit();
}

const currencyOptions = computed(() => props.currencies.map(code => ({ value: code, label: code })));

function pickCurrency(c: string): unknown {
    currency.value = c;

    return commit();
}

function toNumber(v: string | number | null): number | null {
    return v === '' || v == null ? null : Number(v);
}

function clear(): unknown {
    operator.value = 'gt';
    value1.value = null;
    value2.value = null;
    modelValue.value = null;

    return emit('change', null);
}

const active = computed(() => modelValue.value != null);

const locale = useDesignSystemLocale();

function fmt(n: number | null): string {
    if (n == null) return '';
    return n.toLocaleString(locale, {
        minimumFractionDigits: props.precision,
        maximumFractionDigits: props.precision,
    });
}

const summary = computed(() => {
    const v = modelValue.value;
    if (!v) return undefined;
    const cur = v.currency;
    switch (v.operator) {
        case 'gt':
            return `> ${fmt(v.value)} ${cur}`;
        case 'lt':
            return `< ${fmt(v.value)} ${cur}`;
        case 'eq':
            return `= ${fmt(v.value)} ${cur}`;
        case 'neq':
            return `≠ ${fmt(v.value)} ${cur}`;
        case 'between':
            return `${fmt(v.value)} – ${fmt(v.value2)} ${cur}`;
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
                <div class="flex items-start gap-1.5">
                    <div class="relative flex-1">
                        <ScalarOperatorMenu
                            :componentEnvironment="componentEnvironment"
                            :modelValue="operator"
                            :options="NUMBER_OPERATORS"
                            :testid="`${testid}--operator`"
                            @change="pickOperator"
                        />
                    </div>

                    <div class="relative w-24">
                        <ScalarOperatorMenu
                            :componentEnvironment="componentEnvironment"
                            :modelValue="currency"
                            :options="currencyOptions"
                            textClass="font-semibold"
                            :testid="`${testid}--currency`"
                            @change="pickCurrency"
                        />
                    </div>
                </div>

                <div v-if="isBetween" :class="scalarBetween">
                    <TextInput
                        type="number"
                        size="sm"
                        :placeholder="t('stock-money-filter-min')"
                        :modelValue="value1"
                        :data-testid="`${testid}--min`"
                        @change="
                            (typed: string | number | null) => {
                                value1 = toNumber(typed);
                                return commit();
                            }
                        "
                    />
                    <span :class="scalarDash">–</span>
                    <TextInput
                        type="number"
                        size="sm"
                        :placeholder="t('stock-money-filter-max')"
                        :modelValue="value2"
                        :data-testid="`${testid}--max`"
                        @change="
                            (typed: string | number | null) => {
                                value2 = toNumber(typed);
                                return commit();
                            }
                        "
                    />
                </div>
                <TextInput
                    v-else
                    type="number"
                    size="sm"
                    placeholder="e.g. 1,000"
                    :modelValue="value1"
                    :data-testid="`${testid}--value`"
                    @change="
                        (typed: string | number | null) => {
                            value1 = toNumber(typed);
                            return commit();
                        }
                    "
                />
            </div>

            <div :class="scalarFooter">
                <span :class="scalarFooterNote">{{ t('stock-money-filter-applies-as-you-type') }}</span>
                <FilterAction :class="scalarFooterClear" :data-testid="`${testid}--clear-all`" @click="clear">{{ t('stock-money-filter-clear') }}</FilterAction>
            </div>
        </div>
    </FilterTrigger>
</template>
