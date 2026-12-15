<script setup lang="ts">
/**
 * Canonical QueryBuilder pattern — builds a filter as groups of rules
 * ("field condition criteria"), joined by AND/OR, reorderable by dragging.
 *
 * It knows no model: the host passes the `fields` a rule can use and, for
 * field types of its own, `conditions`. Criteria for text, numbers, booleans,
 * a choice and money are built in; any other kind (dates, people) is drawn by
 * the host in the `criteria` slot.
 *
 * `v-model` is the list of groups; every change emits a clean copy of it.
 */
import { computed, ref, toRaw, watch } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import QueryBuilderGroup from './QueryBuilderGroup.vue';
import { defaultQueryBuilderConditions } from './queryBuilderConditions';
import type { QueryBuilderConditions, QueryBuilderCriteriaSlotProps, QueryBuilderField, QueryBuilderGroup as Group } from './queryBuilderTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        fields: QueryBuilderField[];
        /** Conditions per field type, added to (and overriding) the built-in ones. */
        conditions?: QueryBuilderConditions;
        /** The currencies a money rule can pick from. */
        currencies?: string[];
        /** The currency a new money rule starts in. */
        defaultCurrency?: string;
    }>(),
    { conditions: () => ({}), currencies: () => [], defaultCurrency: 'EUR' },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<Group[]>({ default: () => [] });

defineSlots<{
    criteria?: (props: QueryBuilderCriteriaSlotProps) => unknown;
}>();

const allConditions = computed(() => ({ ...defaultQueryBuilderConditions, ...props.conditions }));

/**
 * A deep copy without Vue's proxies. Without it a host that clones the value (structuredClone, a form library)
 * fails after a drag ("Proxy object could not be cloned").
 */
const toCleanValue = (groups: Group[]): Group[] => JSON.parse(JSON.stringify(toRaw(groups)));

// Groups have no id either; a number per group object keeps a row's state with its own group when another is deleted.
const groupNumbers = new WeakMap<object, number>();
let lastGroupNumber = 0;
function groupKey(group: Group): number {
    if (!groupNumbers.has(group)) groupNumbers.set(group, ++lastGroupNumber);
    return groupNumbers.get(group) as number;
}

const value = ref<Group[]>(toCleanValue(modelValue.value ?? []));

function addGroup(): void {
    value.value.push({ sentences: [], preOperator: 'AND' });
    emitValue();
}

function deleteGroup(index: number): void {
    value.value.splice(index, 1);
    emitValue();
}

// What the builder last sent up, as text. A parent that replaces the filter (a reset, another saved
// filter) is followed; what comes back from the builder's own changes is recognised and ignored.
let lastEmitted = JSON.stringify(value.value);

function emitValue(): void {
    const clean = toCleanValue(value.value);
    lastEmitted = JSON.stringify(clean);
    modelValue.value = clean;
}

watch(modelValue, next => {
    const text = JSON.stringify(next ?? []);
    if (text === lastEmitted) return;
    lastEmitted = text;
    value.value = toCleanValue(next ?? []);
});

watch(value, emitValue, { deep: true });
</script>

<template>
    <div data-testid="query-builder" data-slot="query-builder" role="group" :aria-label="t('stock-query-builder-query-builder')">
        <div v-if="value.length === 0" class="flex w-full justify-start">
            <Button variant="link" @click="addGroup">{{ t('stock-query-builder-add-filter') }}</Button>
        </div>

        <div v-else>
            <div v-for="(group, i) in value" :key="groupKey(group)">
                <QueryBuilderGroup
                    :componentEnvironment="componentEnvironment"
                    v-if="group"
                    v-model="value[i]"
                    :fields="fields"
                    :conditions="allConditions"
                    :currencies="currencies"
                    :defaultCurrency="defaultCurrency"
                    :groupIndex="i"
                    :lastGroup="i + 1 === value.length"
                    :firstGroup="i === 0"
                    @delete="deleteGroup(i)"
                    @addGroup="addGroup"
                >
                    <template v-if="$slots.criteria" #criteria="slotProps">
                        <slot name="criteria" v-bind="slotProps" />
                    </template>
                </QueryBuilderGroup>
            </div>
        </div>
    </div>
</template>
