<script setup lang="ts" generic="T extends string | number">
import { createDebouncedAction } from '@/stock-components/lib/debouncedAction';
/**
 * Canonical SelectFilter pattern — a single-select filter, built on the
 * FilterTrigger shell.
 *
 * Picks exactly one value (radio rows). Choosing a row commits and closes the
 * popover. Optional `search` (`'local'` / `'remote'`) and `group`ed options
 * work the same as MultiSelectFilter. Value is `T | null`.
 */
import { computed, ref, watch } from 'vue';
import { Radio, RadioGroup } from '@ui-sdk/vue/radio';
import { Search } from 'lucide-vue-next';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { Avatar } from '@/stock-components/primitives/Avatar';
import { Spinner } from '@/stock-components/primitives/Spinner';
import type { FilterOption } from '@/stock-components/patterns/MultiSelectFilter';
import {
    filterPopoverBody,
    filterSearchWrap,
    filterHintRow,
    filterList,
    filterGroupHeader,
    filterRow,
    filterRowLabel,
    filterRowCount,
    filterLoading,
    filterEmpty,
} from '@/stock-components/patterns/MultiSelectFilter';
import { filterRadioBase, filterRadioOff, filterRadioOn, filterRadioDot, filterRowSelectedLabel } from './select-filter.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

/** The page's handler for the chosen value; a prop holds a list of them when a parent merges its own listener in. */
/** The page's remote search handler. */

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        label: string;
        testid: string;
        options: FilterOption<T>[];
        placeholder?: string;
        disabled?: boolean;
        search?: 'local' | 'remote';
        searchPlaceholder?: string;
        loading?: boolean;
        totalMatching?: number;
        contentClass?: string;
    }>(),
    {
        placeholder: 'Any',
        disabled: false,
        search: undefined,
        searchPlaceholder: 'Search…',
        loading: false,
        totalMatching: undefined,
        contentClass: 'w-64',
    },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<T | null>({ default: null });

const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [value: T | null];
    search: [query: string];
}>();

const query = ref('');
const isRemote = computed(() => props.search === 'remote');

const seen = new Map<T, FilterOption<T>>();
watch(
    () => props.options,
    opts => {
        for (const o of opts) seen.set(o.value, o);
    },
    { immediate: true, deep: true },
);

const debouncedSearch = createDebouncedAction(200);

/** A letter typed into the search (its `@change`): a remote search goes out once typing has paused; a local one only filters. */
function scheduleSearch(text: string | number | null): unknown {
    if (!isRemote.value) return undefined;

    return debouncedSearch.schedule(() => emit('search', String(text ?? '').trim()));
}

const visibleOptions = computed(() => {
    if (props.search === 'local' && query.value.trim()) {
        const q = query.value.trim().toLowerCase();
        return props.options.filter(o => o.label.toLowerCase().includes(q));
    }
    return props.options;
});

interface OptionGroup {
    name: string;
    options: FilterOption<T>[];
}
const groups = computed<OptionGroup[]>(() => {
    const rows = visibleOptions.value;
    if (!rows.some(o => o.group)) return [{ name: '', options: rows }];
    const map = new Map<string, FilterOption<T>[]>();
    for (const o of rows) {
        const key = o.group ?? '';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(o);
    }
    return Array.from(map, ([name, options]) => ({ name, options }));
});

const isEmpty = computed(() => !props.loading && visibleOptions.value.length === 0);
const active = computed(() => modelValue.value != null);
const summary = computed(() => {
    if (!active.value) return undefined;
    return seen.get(modelValue.value as T)?.label ?? String(modelValue.value);
});
const remoteHint = computed(() =>
    isRemote.value && props.totalMatching != null ? `Showing ${visibleOptions.value.length} of ${props.totalMatching}` : undefined,
);

function isSelected(value: T): boolean {
    return modelValue.value === value;
}

function select(value: T): void {
    modelValue.value = value;
    open.value = false;
    emit('change', value);
}

/** The radio group holds the value as text; the option it stands for is found again by it. */
const optionOf = (key: string): FilterOption<T> | undefined => props.options.find(candidate => String(candidate.value) === key);

function onValueChange(key: string | null): void {
    const chosen = key === null ? undefined : optionOf(key);
    if (chosen) select(chosen.value);
}

/** Clears the filter (the chip's ×) and gives back what the page's `@change` returned. */
function clearSelection(): unknown {
    modelValue.value = null;

    return emit('change', null);
}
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
        @clear="clearSelection"
    >
        <div :class="filterPopoverBody">
            <div v-if="search" :class="filterSearchWrap">
                <TextInput v-model="query" @change="scheduleSearch" size="sm" :placeholder="searchPlaceholder" :data-testid="`${testid}--search`">
                    <template #leading><Search class="size-4" aria-hidden="true" /></template>
                </TextInput>
            </div>

            <div v-if="remoteHint" :class="filterHintRow">{{ remoteHint }}</div>

            <RadioGroup :class="filterList" :aria-label="label" :value="modelValue == null ? null : String(modelValue)" @value-change="onValueChange">
                <div v-if="loading" :class="filterLoading"><Spinner size="sm" aria-hidden="true" /> {{ t('stock-select-filter-searching') }}</div>

                <template v-else>
                    <template v-for="group in groups" :key="group.name || '_ungrouped'">
                        <div v-if="group.name" :class="filterGroupHeader">{{ group.name }}</div>
                        <Radio v-for="o in group.options" :key="o.value" :value="String(o.value)" :data-option-label="o.label" :class="filterRow">
                            <span :class="[filterRadioBase, isSelected(o.value) ? filterRadioOn : filterRadioOff]">
                                <span v-if="isSelected(o.value)" :class="filterRadioDot" />
                            </span>
                            <Avatar v-if="o.avatarUrl !== undefined" :src="o.avatarUrl" :name="o.label" size="sm" />
                            <span :class="[filterRowLabel, isSelected(o.value) ? filterRowSelectedLabel : '']">{{ o.label }}</span>
                            <span v-if="o.count != null" :class="filterRowCount">{{ o.count }}</span>
                        </Radio>
                    </template>

                    <div v-if="isEmpty" :class="filterEmpty">{{ t('stock-select-filter-no-matches') }}</div>
                </template>
            </RadioGroup>
        </div>
    </FilterTrigger>
</template>
