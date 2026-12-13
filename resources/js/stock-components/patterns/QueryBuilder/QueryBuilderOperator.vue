<script setup lang="ts">
/** Chooses how a rule or a group joins the one before it: AND or OR. */
import { SegmentedControl } from '@/stock-components/primitives/SegmentedControl';
import type { QueryBuilderOperator } from './queryBuilderTypes';

defineProps<{ ariaLabel: string }>();

const operator = defineModel<QueryBuilderOperator>({ default: 'AND' });

const options: { value: QueryBuilderOperator; label: string }[] = [
    { value: 'AND', label: 'AND' },
    { value: 'OR', label: 'OR' },
];
</script>

<template>
    <SegmentedControl v-model="operator" :options="options" :ariaLabel="ariaLabel" size="sm" />
</template>
