<script setup lang="ts">
/**
 * The input for a rule's criteria, chosen by the kind of criteria its condition
 * takes. Text, numbers, booleans, a pick from the field's choices and money have
 * an input here; any other kind goes to the `criteria` slot, and without a slot
 * shows a disabled placeholder.
 */
import { computed } from 'vue';
import { Combobox } from '@/stock-components/primitives/Combobox';
import { NumberInput } from '@/stock-components/primitives/NumberInput';
import { Select } from '@/stock-components/primitives/Select';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { emptyMoney, MONEY_IN_CONDITION } from './queryBuilderConditions';
import type { QueryBuilderChoice, QueryBuilderCriteriaSlotProps, QueryBuilderField, QueryBuilderMoney } from './queryBuilderTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    componentEnvironment: ComponentEnvironment;
    kind: string | null;
    condition: string;
    field: QueryBuilderField | null;
    fieldType: string | null;
    currencies: string[];
    defaultCurrency: string;
}>();
const t = useTranslate(() => props.componentEnvironment);


const criteria = defineModel<unknown>('criteria');

const open = defineModel<boolean>('open', { default: false });

defineSlots<{
    criteria?: (props: QueryBuilderCriteriaSlotProps) => unknown;
}>();

const choices = computed<QueryBuilderChoice[]>(() => props.field?.options ?? []);
const currencyOptions = computed(() => props.currencies.map(currency => ({ value: currency, label: currency })));

// Numbers can reach the builder as strings from older saved filters.
function toNumber(raw: unknown, parse: (text: string) => number): number | null {
    if (raw === null || raw === undefined || raw === '') return null;
    const parsed = typeof raw === 'string' ? parse(raw) : (raw as number);
    return Number.isNaN(parsed) ? null : parsed;
}

const textValue = computed({
    get: () => (criteria.value as string | null | undefined) ?? null,
    set: (next: string | number | null) => (criteria.value = next),
});

const choiceValue = computed({
    get: () => (criteria.value as string | number | null | undefined) ?? null,
    set: (next: string | number | null) => (criteria.value = next),
});

const integerValue = computed({
    get: () => toNumber(criteria.value, text => parseInt(text, 10)),
    set: (next: number | null) => (criteria.value = next),
});

const decimalValue = computed({
    get: () => toNumber(criteria.value, parseFloat),
    set: (next: number | null) => (criteria.value = next),
});

// The three states of a boolean criteria are stored as true, false and the text 'null'.
const booleanOptions = [
    { value: 'true', label: 'True' },
    { value: 'false', label: 'False' },
    { value: 'null', label: 'Not set' },
];
const booleanValue = computed({
    get: () => (criteria.value === null || criteria.value === undefined ? null : String(criteria.value)),
    set: (next: string | number | null) => {
        criteria.value = next === 'true' ? true : next === 'false' ? false : next;
    },
});

const isMoneyIn = computed(() => props.condition === MONEY_IN_CONDITION);
const money = computed<QueryBuilderMoney>(() =>
    criteria.value && typeof criteria.value === 'object' ? (criteria.value as QueryBuilderMoney) : emptyMoney(props.condition, props.defaultCurrency),
);

function updateMoney(patch: Partial<QueryBuilderMoney>): void {
    criteria.value = { ...money.value, ...patch };
}

const moneyAmount = computed({
    get: () => toNumber(money.value.amount, parseFloat),
    set: (amount: number | null) => updateMoney({ amount }),
});
const moneyCurrency = computed({
    get: () => money.value.currency ?? props.defaultCurrency,
    set: (currency: string | number | null) => updateMoney({ currency: currency === null ? null : String(currency) }),
});
const moneyCurrencies = computed({
    get: () => money.value.currencies ?? [],
    set: (next: string | number | null | (string | number)[]) => updateMoney({ currencies: Array.isArray(next) ? next.map(String) : [] }),
});

if (props.kind === 'money' && !criteria.value) {
    criteria.value = emptyMoney(props.condition, props.defaultCurrency);
}
</script>

<template>
    <TextInput v-if="kind === 'text'" v-model="textValue" type="text" :placeholder="t('stock-query-builder-criteria-enter-text')" :aria-label="t('stock-query-builder-criteria-filter-value')" />
    <NumberInput
        v-else-if="kind === 'integer'"
        v-model="integerValue"
        :aria-label="t('stock-query-builder-criteria-filter-value')"
        :placeholder="t('stock-query-builder-criteria-enter-integer')"
        :formatOptions="{ maximumFractionDigits: 0 }"
        class="w-full"
    />
    <NumberInput v-else-if="kind === 'number'" v-model="decimalValue" :aria-label="t('stock-query-builder-criteria-filter-value')" :placeholder="t('stock-query-builder-criteria-enter-decimal')" class="w-full" />
    <Select
        :componentEnvironment="componentEnvironment"
        v-else-if="kind === 'boolean'"
        v-model="booleanValue"
        v-model:open="open"
        :placeholder="t('stock-query-builder-criteria-select-value')"
        :aria-label="t('stock-query-builder-criteria-filter-value')"
        :options="booleanOptions"
    />
    <Select
        :componentEnvironment="componentEnvironment"
        v-else-if="kind === 'select_option'"
        v-model="choiceValue"
        v-model:open="open"
        :placeholder="t('stock-query-builder-criteria-select-option')"
        :aria-label="t('stock-query-builder-criteria-filter-value')"
        :options="choices"
    />
    <template v-else-if="kind === 'money'">
        <Combobox
            :componentEnvironment="componentEnvironment"
            v-if="isMoneyIn"
            v-model="moneyCurrencies"
            :placeholder="t('stock-query-builder-criteria-select-currencies')"
            :options="currencyOptions"
            multiple
            clearable
        />
        <div v-else class="grid grid-cols-12 gap-1.5">
            <div class="col-span-7">
                <NumberInput v-model="moneyAmount" :aria-label="t('stock-query-builder-criteria-amount')" :placeholder="t('stock-query-builder-criteria-enter-amount')" class="w-full" />
            </div>
            <div class="col-span-5">
                <Select
                    :componentEnvironment="componentEnvironment"
                    v-model="moneyCurrency"
                    :placeholder="t('stock-query-builder-criteria-currency')"
                    :aria-label="t('stock-query-builder-criteria-currency')"
                    :options="currencyOptions"
                />
            </div>
        </div>
    </template>
    <slot
        v-else-if="$slots.criteria && kind"
        name="criteria"
        :kind="kind"
        :condition="condition"
        :field="field"
        :fieldType="fieldType"
        :modelValue="criteria"
        :update="(next: unknown) => (criteria = next)"
    />
    <TextInput v-else :placeholder="t('stock-query-builder-criteria-criteria')" :aria-label="t('stock-query-builder-criteria-filter-value')" disabled />
</template>
