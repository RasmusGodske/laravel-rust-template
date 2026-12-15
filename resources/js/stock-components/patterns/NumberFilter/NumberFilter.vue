<script setup lang="ts">
/**
 * Canonical NumberFilter pattern — a numeric predicate filter, built on the
 * FilterTrigger shell.
 *
 * The value is a predicate: an operator (Above / Below / Between / Equals /
 * Not equals) plus its operand(s), so one filter covers what would otherwise be
 * several. `precision` picks integer (0) vs decimal input. A `null` model means
 * no filter is set.
 *
 * The operator menu is an inline, contained dropdown (not a portalled Select)
 * so it can't trip the surrounding popover's click-outside dismissal.
 */
import { computed, ref, watch } from 'vue';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { TextInput } from '@/stock-components/primitives/TextInput';
import ScalarOperatorMenu from './ScalarOperatorMenu.vue';
import { scalarBody, scalarControls, scalarBetween, scalarDash, scalarFooter, scalarFooterNote, scalarFooterClear } from './number-filter.styles';
import { NUMBER_OPERATORS, type NumberOperator, type NumberPredicate } from './number-filter.types';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        label: string;
        testid: string;
        placeholder?: string;
        disabled?: boolean;
        /** Decimal places allowed in the input + shown in the summary (0 = integer). */
        precision?: number;
        contentClass?: string;
    }>(),
    { placeholder: 'Any', disabled: false, precision: 0, contentClass: 'w-72' },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<NumberPredicate | null>({ default: null });

const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [value: NumberPredicate | null];
}>();

const operator = ref<NumberOperator>('gt');
const value1 = ref<number | null>(null);
const value2 = ref<number | null>(null);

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
    const hasValue = isBetween.value ? value1.value != null && value2.value != null : value1.value != null;
    modelValue.value = hasValue ? { operator: operator.value, value: value1.value, value2: isBetween.value ? value2.value : null } : null;

    return emit('change', modelValue.value);
}

function pickOperator(op: NumberOperator): unknown {
    operator.value = op;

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
    switch (v.operator) {
        case 'gt':
            return `> ${fmt(v.value)}`;
        case 'lt':
            return `< ${fmt(v.value)}`;
        case 'eq':
            return `= ${fmt(v.value)}`;
        case 'neq':
            return `≠ ${fmt(v.value)}`;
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
                    :options="NUMBER_OPERATORS"
                    :testid="`${testid}--operator`"
                    @change="pickOperator"
                />

                <div v-if="isBetween" :class="scalarBetween">
                    <TextInput
                        type="number"
                        size="sm"
                        :placeholder="t('stock-number-filter-min')"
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
                        :placeholder="t('stock-number-filter-max')"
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
                    placeholder="e.g. 10"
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
                <span :class="scalarFooterNote">{{ t('stock-number-filter-applies-as-you-type') }}</span>
                <FilterAction :class="scalarFooterClear" :data-testid="`${testid}--clear-all`" @click="clear"> {{ t('stock-number-filter-clear') }} </FilterAction>
            </div>
        </div>
    </FilterTrigger>
</template>
