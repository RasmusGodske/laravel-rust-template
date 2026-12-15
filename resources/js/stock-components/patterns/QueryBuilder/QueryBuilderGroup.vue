<script setup lang="ts">
/** A group of rules on a muted panel, reorderable by dragging, with the AND/OR toward the group above. */
import { onMounted, ref, watch } from 'vue';
import { Sortable } from '@/stock-components/primitives/Sortable';
import { Button } from '@/stock-components/primitives/Button';
import QueryBuilderOperator from './QueryBuilderOperator.vue';
import QueryBuilderSentence from './QueryBuilderSentence.vue';
import type {
    QueryBuilderConditions,
    QueryBuilderCriteriaSlotProps,
    QueryBuilderField,
    QueryBuilderGroup,
    QueryBuilderOperator as Operator,
    QueryBuilderSentence as Sentence,
} from './queryBuilderTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    componentEnvironment: ComponentEnvironment;
    fields: QueryBuilderField[];
    conditions: QueryBuilderConditions;
    currencies: string[];
    defaultCurrency: string;
    firstGroup: boolean;
    lastGroup: boolean;
    groupIndex: number;
}>();
const t = useTranslate(() => props.componentEnvironment);


const group = defineModel<QueryBuilderGroup>({ required: true });

const emit = defineEmits<{
    addGroup: [];
    delete: [];
}>();

defineSlots<{
    criteria?: (props: QueryBuilderCriteriaSlotProps) => unknown;
}>();

const ruleNumbers = new WeakMap<object, number>();
let lastRuleNumber = 0;
function ruleKey(sentence: Sentence): string {
    if (!ruleNumbers.has(sentence)) ruleNumbers.set(sentence, ++lastRuleNumber);
    return `${ruleNumbers.get(sentence)}`;
}

function addSentence(): void {
    group.value.sentences.push({ field: '', condition: '', criteria: '', preOperator: 'AND', type: '' });
}

function updateSentence(index: number, sentence: Sentence): void {
    group.value.sentences[index] = sentence;
}

function deleteSentence(index: number): void {
    group.value.sentences.splice(index, 1);
    if (group.value.sentences.length === 0) {
        emit('delete');

        return;
    }
}

function moveSentence(index: number, direction: 'up' | 'down'): void {
    const rules = group.value.sentences;
    const to = direction === 'up' ? index - 1 : index + 1;
    if (to < 0 || to >= rules.length) return;
    const joins = rules.map(rule => rule.preOperator);
    [rules[index], rules[to]] = [rules[to], rules[index]];
    rules.forEach((rule, position) => (rule.preOperator = joins[position]));
}

const panel = ref<HTMLElement | null>(null);

/** What the rule's value control shows (the text of a date or a user, the typed text or number), read where the person reads it. */
function shownCriteria(sentence: Sentence): string {
    const part = panel.value?.querySelector(`[data-agent-part="${props.groupIndex}.${group.value.sentences.indexOf(sentence)}.criteria"]`);
    if (part) {
        const shown = [...Array.from(part.querySelectorAll('input')).map(input => input.value), part.textContent ?? '']
            .map(text => text.replace(/\s+/g, ' ').trim())
            .filter(Boolean)
            .join(' ');
        if (shown) return shown;
    }

    return typeof sentence.criteria === 'string' || typeof sentence.criteria === 'number' ? String(sentence.criteria) : '';
}

function ruleText(sentence: Sentence): string {
    const field = props.fields.find(candidate => candidate.key === sentence.field)?.label ?? '';
    const condition = props.conditions[sentence.type]?.find(candidate => candidate.value === sentence.condition)?.label ?? sentence.condition;

    return [field, condition, shownCriteria(sentence)].filter(Boolean).join(' ') || 'Empty rule';
}

function updateNextPreOperator(index: number, operator: Operator): void {
    const next = group.value.sentences[index + 1];
    if (next) next.preOperator = operator;
}

// A group left without rules goes away, also when its last rule was dragged out.
watch(
    () => group.value?.sentences?.length,
    length => {
        if (length === 0) emit('delete');
    },
);

onMounted(() => {
    if (group.value && group.value.sentences.length === 0) void addSentence();
});
</script>

<template>
    <div class="transition-all">
        <div v-if="!firstGroup" class="my-2 flex w-full justify-center">
            <QueryBuilderOperator v-model="group.preOperator" ariaLabel="Join with the group above" />
        </div>
        <div ref="panel" class="relative w-full rounded-md bg-muted p-2">
            <div v-if="group.sentences.length === 0">
                <Button @click="addSentence">{{ t('stock-query-builder-group-add-condition') }}</Button>
            </div>
            <Sortable
                v-else
                v-model="group.sentences"
                :itemLabel="ruleText"
                group="query-sentences"
                :itemKey="ruleKey"
                handle=".drag-handle"
                :animation="300"
                ghostClass="opacity-50"
                dragClass="opacity-0"
                class="space-y-1"
            >
                <template #item="{ element: sentence, index: i }">
                    <QueryBuilderSentence
                        :componentEnvironment="componentEnvironment"
                        :key="ruleKey(sentence)"
                        :sentence="sentence"
                        :groupIndex="groupIndex"
                        :ruleIndex="i"
                        :fields="fields"
                        :conditions="conditions"
                        :currencies="currencies"
                        :defaultCurrency="defaultCurrency"
                        :nextSentence="i + 1 === group.sentences.length ? null : group.sentences[i + 1]"
                        :lastItem="i + 1 === group.sentences.length"
                        @update:sentence="updateSentence(i, $event)"
                        @delete="() => deleteSentence(i)"
                        @move="(direction: 'up' | 'down') => moveSentence(i, direction)"
                        @addSentence="addSentence"
                        @update:nextSentencePreOperator="updateNextPreOperator(i, $event)"
                    >
                        <template v-if="$slots.criteria" #criteria="slotProps">
                            <slot name="criteria" v-bind="slotProps" />
                        </template>
                    </QueryBuilderSentence>
                </template>
            </Sortable>
        </div>
        <div v-if="lastGroup" class="mt-5 flex w-full justify-center">
            <Button type="button" variant="outline" @click="() => emit('addGroup')">{{ t('stock-query-builder-group-add') }}</Button>
        </div>
    </div>
</template>
