<script setup lang="ts" generic="T extends string | number">
import { createDebouncedAction } from '@/stock-components/lib/debouncedAction';
/**
 * Canonical MultiSelectFilter pattern — a checkbox multi-select filter, built
 * on the FilterTrigger shell.
 *
 * Picks several values from an option list (OR within the filter). Optional
 * `search` — `'local'` filters the given options client-side, `'remote'` calls
 * a debounced `@search` and renders whatever options the parent feeds back
 * (loading state, "X of Y" hint, and a pinned "Selected" section so chosen rows
 * stay visible when they fall out of the current results). Options carrying a
 * `group` render under uppercase section headers.
 *
 * Uncontrolled open by default; `v-model:open` (and FilterBar single-open
 * coordination) flow through the shell.
 */
import { computed, ref, watch } from 'vue';
import { Check, Search } from 'lucide-vue-next';
import { Checkbox, CheckboxGroup } from '@ui-sdk/vue/checkbox';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { FilterTrigger } from '@/stock-components/patterns/FilterTrigger';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { Avatar } from '@/stock-components/primitives/Avatar';
import { Spinner } from '@/stock-components/primitives/Spinner';
import {
    filterPopoverBody,
    filterSearchWrap,
    filterHintRow,
    filterList,
    filterGroupHeader,
    filterSelectedHeader,
    filterRow,
    filterRowLabel,
    filterRowCount,
    filterLoading,
    filterEmpty,
    filterFooter,
    filterFooterCount,
    filterFooterClear,
} from './multi-select-filter.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

export interface FilterOption<V extends string | number = string | number> {
    value: V;
    label: string;
    count?: number;
    group?: string;
    avatarUrl?: string | null;
}

/** The page's handler for the ticked values; a prop holds a list of them when a parent merges its own listener in. */
/** The page's remote search handler. */

const props = withDefaults(
    defineProps<{
        componentEnvironment: ComponentEnvironment;
        label: string;
        /** Accessible name of the chip button when it should differ from `label`; defaults to `label`. */
        ariaLabel?: string;
        testid: string;
        options: FilterOption<T>[];
        placeholder?: string;
        disabled?: boolean;
        /** Enable search; `remote` defers filtering to the parent via `@search`. */
        search?: 'local' | 'remote';
        searchPlaceholder?: string;
        /** Remote: whether a fetch is in flight. */
        loading?: boolean;
        /** Remote: total matches, for the "Showing X of Y" hint. */
        totalMatching?: number;
        contentClass?: string;
    }>(),
    {
        ariaLabel: undefined,
        placeholder: 'Any',
        disabled: false,
        search: undefined,
        searchPlaceholder: 'Search…',
        loading: false,
        totalMatching: undefined,
        contentClass: 'w-72',
    },
);
const t = useTranslate(() => props.componentEnvironment);


const modelValue = defineModel<T[]>({ default: () => [] });

const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [values: T[]];
    search: [query: string];
}>();

// The tick box drawn in a row: the canonical Checkbox's look, on a span, because the row itself is the control (a button).
const filterCheckBox =
    'inline-flex size-4 shrink-0 items-center justify-center rounded-sm border shadow-sm transition-[color,box-shadow] duration-200';
const filterCheckBoxOff = 'border-input bg-white';
const filterCheckBoxOn = 'border-transparent bg-primary';
const filterCheckMark = 'size-3 stroke-[3] text-primary-foreground';

const query = ref('');
const isRemote = computed(() => props.search === 'remote');

// Remember every option we've seen so selected rows stay labelled even after a
// remote search stops returning them.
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

const selectedSet = computed(() => new Set(modelValue.value));

const visibleOptions = computed(() => {
    if (props.search === 'local' && query.value.trim()) {
        const q = query.value.trim().toLowerCase();
        return props.options.filter(o => o.label.toLowerCase().includes(q));
    }
    return props.options;
});

const selectedRows = computed<FilterOption<T>[]>(() =>
    isRemote.value ? modelValue.value.map(v => seen.get(v)).filter((o): o is FilterOption<T> => o != null) : [],
);
const pinnedValues = computed(() => new Set(selectedRows.value.map(o => o.value)));

interface OptionGroup {
    name: string;
    options: FilterOption<T>[];
}
const groups = computed<OptionGroup[]>(() => {
    const rows = isRemote.value ? visibleOptions.value.filter(o => !pinnedValues.value.has(o.value)) : visibleOptions.value;
    if (!rows.some(o => o.group)) return [{ name: '', options: rows }];
    const map = new Map<string, FilterOption<T>[]>();
    for (const o of rows) {
        const key = o.group ?? '';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(o);
    }
    return Array.from(map, ([name, options]) => ({ name, options }));
});

const isEmpty = computed(() => !props.loading && visibleOptions.value.length === 0 && selectedRows.value.length === 0);

const active = computed(() => modelValue.value.length > 0);

const summary = computed(() => {
    if (modelValue.value.length === 0) return undefined;
    const first = seen.get(modelValue.value[0]);
    const firstLabel = first?.label ?? String(modelValue.value[0]);
    const extra = modelValue.value.length - 1;
    return extra > 0 ? `${firstLabel} +${extra}` : firstLabel;
});

const selectedCountLabel = computed(() => (modelValue.value.length === 1 ? '1 selected' : `${modelValue.value.length} selected`));

const remoteHint = computed(() =>
    isRemote.value && props.totalMatching != null ? `Showing ${visibleOptions.value.length} of ${props.totalMatching}` : undefined,
);

/** The group holds the ticked values as text; a change of it is a row ticked or unticked. The values keep the order they were ticked in, not the order of the rows. */
function onValueChange(keys: string[]): void {
    const ticked = new Set(keys);
    const kept = modelValue.value.filter(value => ticked.has(String(value)));
    const keptKeys = new Set(kept.map(String));
    const added = keys
        .filter(key => !keptKeys.has(key))
        .map(key => optionOf(key)?.value)
        .filter((value): value is T => value !== undefined);
    const next = [...kept, ...added];
    modelValue.value = next;
    emit('change', next);
}

/** An option is found again by its value as text (a pinned row that fell out of the options is remembered). */
const optionOf = (key: string): FilterOption<T> | undefined =>
    props.options.find(candidate => String(candidate.value) === key) ?? [...seen.values()].find(candidate => String(candidate.value) === key);

/** Clears the filter (its Clear all, or the chip's ×) and gives back what the page's `@change` returned. */
function clearAll(): unknown {
    modelValue.value = [];

    return emit('change', []);
}
</script>

<template>
    <FilterTrigger
        :componentEnvironment="componentEnvironment"
        v-model:open="open"
        :label="label"
        :ariaLabel="ariaLabel"
        :summary="summary"
        :placeholder="placeholder"
        :active="active"
        :disabled="disabled"
        :testid="testid"
        :contentClass="contentClass"
        @clear="clearAll"
    >
        <div :class="filterPopoverBody">
            <div v-if="search" :class="filterSearchWrap">
                <TextInput v-model="query" @change="scheduleSearch" size="sm" :placeholder="searchPlaceholder" :data-testid="`${testid}--search`">
                    <template #leading><Search class="size-4" aria-hidden="true" /></template>
                </TextInput>
            </div>

            <div v-if="remoteHint" :class="filterHintRow">{{ remoteHint }}</div>

            <CheckboxGroup :class="filterList" :aria-label="label" :value="modelValue.map(String)" @value-change="onValueChange">
                <template v-if="selectedRows.length">
                    <div :class="filterSelectedHeader">{{ t('stock-multi-select-filter-selected') }}</div>
                    <Checkbox
                        v-for="o in selectedRows"
                        :key="`sel-${o.value}`"
                        :value="String(o.value)"
                        data-slot="filter-row"
                        :aria-label="o.label"
                        :data-option-label="o.label"
                        :class="filterRow"
                    >
                        <span :class="[filterCheckBox, filterCheckBoxOn]"><Check :class="filterCheckMark" aria-hidden="true" /></span>
                        <Avatar v-if="o.avatarUrl !== undefined" :src="o.avatarUrl" :name="o.label" size="sm" />
                        <span :class="filterRowLabel">{{ o.label }}</span>
                        <span v-if="o.count != null" :class="filterRowCount">{{ o.count }}</span>
                    </Checkbox>
                </template>

                <div v-if="loading" :class="filterLoading"><Spinner size="sm" aria-hidden="true" /> {{ t('stock-multi-select-filter-searching') }}</div>

                <template v-else>
                    <template v-for="group in groups" :key="group.name || '_ungrouped'">
                        <div v-if="group.name" :class="filterGroupHeader">{{ group.name }}</div>
                        <Checkbox
                            v-for="o in group.options"
                            :key="o.value"
                            :value="String(o.value)"
                            data-slot="filter-row"
                            :aria-label="o.label"
                            :data-option-label="o.label"
                            :class="filterRow"
                        >
                            <span :class="[filterCheckBox, selectedSet.has(o.value) ? filterCheckBoxOn : filterCheckBoxOff]">
                                <Check v-if="selectedSet.has(o.value)" :class="filterCheckMark" aria-hidden="true" />
                            </span>
                            <Avatar v-if="o.avatarUrl !== undefined" :src="o.avatarUrl" :name="o.label" size="sm" />
                            <span :class="filterRowLabel">{{ o.label }}</span>
                            <span v-if="o.count != null" :class="filterRowCount">{{ o.count }}</span>
                        </Checkbox>
                    </template>

                    <div v-if="isEmpty" :class="filterEmpty">{{ t('stock-multi-select-filter-no-matches') }}</div>
                </template>
            </CheckboxGroup>

            <div :class="filterFooter">
                <span :class="filterFooterCount">{{ selectedCountLabel }}</span>
                <FilterAction :class="filterFooterClear" :data-testid="`${testid}--clear-all`" @click="clearAll"> {{ t('stock-multi-select-filter-clear') }} </FilterAction>
            </div>
        </div>
    </FilterTrigger>
</template>

<style>
/* An option row is the SDK's checkbox (a button), and the canonical Checkbox's global rule on every SDK checkbox (a bordered white box that fills with the text colour when ticked) applies to it wherever that file is in the page. This puts the row back to a plain list row in every state. Same layer as that rule and more specific, so the row's own utility classes (the hover tint) still win over both. */
@layer base {
    button[role='checkbox'][data-slot='checkbox'][data-option-label] {
        justify-content: flex-start;
        border-width: 0;
        background-color: transparent;
    }
}
</style>
