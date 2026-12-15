<script setup lang="ts">
/**
 * One rule of the builder: field, condition and criteria on a row, with the AND/OR
 * toward the next rule, a delete button and a handle to drag the row by.
 *
 * Choosing another field picks a valid condition and resets the criteria; choosing
 * another condition resets the criteria when it takes another kind of input. The
 * resets happen on the choice itself, because the row is rebuilt as soon as its
 * field changes (see `ruleKey` in QueryBuilderGroup).
 */
import { computed, onMounted, ref } from 'vue';
import { CircleX, MoreVertical, ChevronDown, ChevronUp } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import { Select } from '@/stock-components/primitives/Select';
import QueryBuilderCriteria from './QueryBuilderCriteria.vue';
import QueryBuilderFieldPicker from './QueryBuilderFieldPicker.vue';
import QueryBuilderOperator from './QueryBuilderOperator.vue';
import { emptyMoney, initialCriteria, MONEY_IN_CONDITION } from './queryBuilderConditions';
import type {
    QueryBuilderConditions,
    QueryBuilderCriteriaSlotProps,
    QueryBuilderField,
    QueryBuilderOperator as Operator,
    QueryBuilderSentence,
} from './queryBuilderTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    componentEnvironment: ComponentEnvironment;
    fields: QueryBuilderField[];
    conditions: QueryBuilderConditions;
    currencies: string[];
    defaultCurrency: string;
    lastItem: boolean;
    nextSentence: QueryBuilderSentence | null;
    groupIndex: number;
    ruleIndex: number;
}>();
const t = useTranslate(() => props.componentEnvironment);


const sentence = defineModel<QueryBuilderSentence>('sentence', { required: true });

const emit = defineEmits<{
    addSentence: [];
    delete: [];
    move: [direction: 'up' | 'down'];
    'update:nextSentencePreOperator': [operator: Operator];
}>();

defineSlots<{
    criteria?: (props: QueryBuilderCriteriaSlotProps) => unknown;
}>();

const fieldOpenByPerson = ref(false);
const conditionOpenByPerson = ref(false);
const criteriaOpenByPerson = ref(false);
const fieldOpen = computed({
    get: () => fieldOpenByPerson.value,
    set: (open: boolean) => (fieldOpenByPerson.value = open),
});
const conditionOpen = computed({
    get: () => conditionOpenByPerson.value,
    set: (open: boolean) => (conditionOpenByPerson.value = open),
});
const criteriaOpen = computed({
    get: () => criteriaOpenByPerson.value,
    set: (open: boolean) => (criteriaOpenByPerson.value = open),
});

const typeOfField = (key: string | undefined): string | null => props.fields.find(f => f.key === key)?.type ?? null;

const currentField = computed(() => props.fields.find(f => f.key === sentence.value.field) ?? null);
const currentFieldType = computed(() => currentField.value?.type ?? null);

const conditionsFor = (fieldType: string | null) => (fieldType ? (props.conditions[fieldType] ?? []) : []);
const conditionOptions = computed(() => conditionsFor(currentFieldType.value).map(c => ({ value: c.value, label: c.label })));
const criteriaKindOf = (fieldType: string | null, condition: string | undefined) =>
    conditionsFor(fieldType).find(c => c.value === condition)?.criteria ?? null;
const criteriaShapeOf = (fieldType: string | null, condition: string | undefined) => conditionsFor(fieldType).find(c => c.value === condition)?.shape;
const criteriaKind = computed(() => criteriaKindOf(currentFieldType.value, sentence.value.condition));

function resetCriteria(oldType: string | null | undefined, newType: string | null | undefined): void {
    // The same type keeps the criteria it has.
    if (oldType === newType && sentence.value.criteria !== undefined) return;
    sentence.value.criteria = initialCriteria(newType, props.defaultCurrency);
}

/** The person chose another field: take a condition it offers, and start its criteria over. */
function pickField(key: string): void {
    const oldFieldType = currentFieldType.value;
    const newFieldType = typeOfField(key);

    sentence.value.field = key;
    sentence.value.type = newFieldType ?? '';

    const validConditions = conditionsFor(newFieldType).map(c => c.value);
    if (!validConditions.includes(sentence.value.condition)) {
        sentence.value.condition = validConditions[0];
    }

    // Deliberately the field types, as the old builder did: a text or decimal field starts empty (null),
    // an integer 0, a boolean true. Only a condition change works by criteria kind.
    resetCriteria(oldFieldType, newFieldType);
}

/** The person chose another condition: start the criteria over when it takes another kind of input. */
function pickCondition(condition: string | number | null): void {
    if (typeof condition !== 'string') return;

    const oldCondition = sentence.value.condition;
    const fieldType = currentFieldType.value;
    const oldKind = criteriaKindOf(fieldType, oldCondition);
    const newKind = criteriaKindOf(fieldType, condition);

    sentence.value.condition = condition;

    if (oldKind !== newKind) {
        resetCriteria(oldKind, newKind);
        return;
    }

    // Switching between an amount and a list of currencies starts the money over.
    if (newKind === 'money' && (oldCondition === MONEY_IN_CONDITION) !== (condition === MONEY_IN_CONDITION)) {
        sentence.value.criteria = emptyMoney(condition, props.defaultCurrency);
        return;
    }

    // Criteria of another shape under the same kind (a date point and a date range) cannot carry over.
    if (criteriaShapeOf(fieldType, oldCondition) !== criteriaShapeOf(fieldType, condition)) {
        sentence.value.criteria = null;
    }
}

onMounted(() => {
    // A new rule starts on the first field, as if that field had been picked.
    if (!sentence.value.field && props.fields.length > 0) {
        pickField(props.fields[0].key);
    }
    if (!sentence.value.condition && conditionOptions.value.length > 0) {
        sentence.value.condition = conditionOptions.value[0].value;
    }
    if (sentence.value.field && !sentence.value.type && currentFieldType.value) {
        sentence.value.type = currentFieldType.value;
    }
});
</script>

<template>
    <div class="flex gap-1.5 py-0.5 transition-all" data-testid="query-builder-sentence">
        <div class="drag-handle group flex w-4 flex-shrink-0 cursor-move items-center justify-start transition-all duration-200">
            <MoreVertical
                aria-hidden="true"
                class="size-4 flex-shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            />
        </div>
        <div class="grid flex-1 grid-cols-12 gap-1.5">
            <div class="col-span-4">
                <QueryBuilderFieldPicker
                    :componentEnvironment="componentEnvironment"
                    v-model:open="fieldOpen"
                    :modelValue="sentence.field"
                    :fields="fields"
                    @update:modelValue="pickField"
                />
            </div>
            <div class="col-span-2">
                <Select
                    :componentEnvironment="componentEnvironment"
                    v-model:open="conditionOpen"
                    :modelValue="sentence.condition"
                    @update:modelValue="pickCondition"
                    :options="conditionOptions"
                    :placeholder="t('stock-query-builder-sentence-select-condition')"
                    :aria-label="t('stock-query-builder-sentence-condition')"
                    data-testid="query-builder-condition"
                />
            </div>
            <div class="col-span-4">
                <QueryBuilderCriteria
                    :componentEnvironment="componentEnvironment"
                    v-model:criteria="sentence.criteria"
                    v-model:open="criteriaOpen"
                    :kind="criteriaKind"
                    :condition="sentence.condition"
                    :field="currentField"
                    :fieldType="currentFieldType"
                    :currencies="currencies"
                    :defaultCurrency="defaultCurrency"
                >
                    <template v-if="$slots.criteria" #criteria="slotProps">
                        <slot name="criteria" v-bind="slotProps" />
                    </template>
                </QueryBuilderCriteria>
            </div>
            <div class="col-span-2">
                <div class="flex size-full items-center justify-center">
                    <div class="grid w-full grid-cols-10">
                        <div class="col-span-7 flex h-full items-center justify-center">
                            <Button v-if="lastItem" variant="secondary" class="px-2 py-1" @click="() => emit('addSentence')"> {{ t('stock-query-builder-sentence-add') }} </Button>
                            <QueryBuilderOperator
                                v-else-if="nextSentence"
                                ariaLabel="Join with the next rule"
                                :modelValue="nextSentence.preOperator"
                                @update:modelValue="emit('update:nextSentencePreOperator', $event)"
                            />
                        </div>
                        <div class="col-span-3 flex h-full items-center justify-center">
                            <div class="flex items-center gap-0.5">
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    :title="t('stock-query-builder-sentence-move-up')"
                                    :aria-label="t('stock-query-builder-sentence-move-up')"
                                    :disabled="ruleIndex === 0"
                                    @click="() => emit('move', 'up')"
                                >
                                    <ChevronUp aria-hidden="true" class="size-4 text-muted-foreground" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    :title="t('stock-query-builder-sentence-move-down')"
                                    :aria-label="t('stock-query-builder-sentence-move-down')"
                                    :disabled="lastItem"
                                    @click="() => emit('move', 'down')"
                                >
                                    <ChevronDown aria-hidden="true" class="size-4 text-muted-foreground" />
                                </Button>
                                <Button variant="ghost" size="icon-sm" :title="t('stock-query-builder-sentence-delete')" :aria-label="t('stock-query-builder-sentence-delete')" @click="() => emit('delete')">
                                    <CircleX aria-hidden="true" class="size-5 text-muted-foreground hover:text-body-strong" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
