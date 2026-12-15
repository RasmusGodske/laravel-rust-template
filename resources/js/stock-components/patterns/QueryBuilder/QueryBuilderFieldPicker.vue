<script setup lang="ts">
/** Picks the field of a rule: a searchable list, grouped by the fields' headings. */
import { computed } from 'vue';
import { Combobox } from '@/stock-components/primitives/Combobox';
import type { QueryBuilderField } from './queryBuilderTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    componentEnvironment: ComponentEnvironment;
    fields: QueryBuilderField[];
}>();
const t = useTranslate(() => props.componentEnvironment);


const field = defineModel<string>({ default: '' });
const open = defineModel<boolean>('open', { default: false });

const options = computed(() => props.fields.map(candidate => ({ value: candidate.key, label: candidate.label, group: candidate.group })));

// A saved rule on a column since removed has a key no field matches; the picker then shows the key.
const selected = computed<string | null>({
    get: () => field.value || null,
    set: next => {
        if (typeof next === 'string') field.value = next;
    },
});
</script>

<template>
    <Combobox
        :componentEnvironment="componentEnvironment"
        v-model="selected"
        v-model:open="open"
        :options="options"
        :placeholder="t('stock-query-builder-field-picker-select-field')"
        searchable
        filterLocally
        data-testid="query-builder-field"
    />
</template>
