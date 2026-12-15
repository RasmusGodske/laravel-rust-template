<script setup lang="ts">
import { createDebouncedAction } from '@/stock-components/lib/debouncedAction';
/**
 * Canonical FilterBar pattern — lays out a row of filter chips (+ an optional
 * always-visible search input) and coordinates single-open (opening one chip
 * closes the others) via a provided context the child FilterTriggers inject. A
 * chip used outside a bar stays fully self-managed.
 *
 * The bar owns only generic mechanics — layout, single-open, the "Clear all"
 * affordance, and (when `searchable`) the search *input*. It does NOT own the
 * page's model: pass `activeCount`, handle `@clearAll`, and bind `v-model:search`
 * — only the page knows its filter model and what "cleared" means. Search is an
 * always-visible input, NOT a filter chip (different interaction), but it lives
 * here so the whole filtering row is one component. Clear-all clears search too,
 * but calls only `@clearAll` — never `@search` as well, so a consumer
 * wiring both handlers gets one signal per click, not a racing pair.
 */
import { provide, ref, watch } from 'vue';
import { Filter, Search } from 'lucide-vue-next';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FilterAction } from '@/stock-components/patterns/FilterTrigger';
import { filterBarContextKey, type FilterBarContext } from '@/stock-components/patterns/FilterTrigger';
import { filterBarRoot, filterBarIcon, filterBarSearch, filterBarClearAll, filterBarBadge } from './filter-bar.styles';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/** The page's search handler; a prop holds a list of them when a parent merges its own listener in. */
/** The page's Clear all handler. */

const props = withDefaults(
    defineProps<{
        /** Number of active filters — drives the "Clear all N" button (0 hides it). */
        activeCount?: number;
        testid?: string;
        /** Show an always-visible search input at the leading edge. */
        searchable?: boolean;
        searchPlaceholder?: string;
        /** Accessible name of the search input; name what is searched ("Search projects"). */
        searchAriaLabel?: string;
    }>(),
    {
        activeCount: 0,
        testid: undefined,
        searchable: false,
        searchPlaceholder: 'Search…',
        searchAriaLabel: 'Search',
    },
);

/** The search query — the page owns it (like activeCount), the bar renders the input. */
const search = defineModel<string>('search', { default: '' });

const emit = defineEmits<{
    search: [query: string];
    clearAll: [];
}>();

// Single-open coordination: track which trigger (by its symbol identity) is open.
const openId = ref<symbol | null>(null);
const context: FilterBarContext = {
    isOpen: id => openId.value === id,
    setOpen: (id, open) => {
        openId.value = open ? id : openId.value === id ? null : openId.value;
    },
};
provide(filterBarContextKey, context);

// Responsive input bound to a local ref; the model + @search are debounced so
// remote-search pages don't fetch on every keystroke.
const query = ref(search.value);
const debouncedSearch = createDebouncedAction(200);

function scheduleSearch(text: string | number | null): Promise<unknown> {
    return debouncedSearch.schedule(() => {
        const typed = String(text ?? '');
        search.value = typed;

        return emit('search', typed);
    });
}
// Keep the input in sync when the query is reset from outside (e.g. clear-all).
watch(search, v => {
    if (v !== query.value) query.value = v;
});

function onClearAll(): unknown {
    if (props.searchable) {
        // Clear the input + model WITHOUT a search, so the parent gets exactly one signal: `@clearAll`.
        query.value = '';
        search.value = '';
    }
    const answer = emit('clearAll');
    // A search still waiting is dropped: its letters are answered by the clear that replaced it.
    debouncedSearch.cancel(answer);

    return answer;
}

const t = useInjectedTranslate();
</script>

<template>
    <div :class="filterBarRoot" :data-testid="testid">
        <TextInput
            v-if="searchable"
            v-model="query"
            @change="scheduleSearch"
            :aria-label="searchAriaLabel"
            :placeholder="searchPlaceholder"
            :class="filterBarSearch"
            :data-testid="testid ? `${testid}--search` : undefined"
        >
            <template #leading><Search class="size-4" aria-hidden="true" /></template>
        </TextInput>
        <slot v-else name="leading">
            <Filter :class="filterBarIcon" aria-hidden="true" />
        </slot>

        <slot />

        <FilterAction
            v-if="props.activeCount > 0"
            :class="filterBarClearAll"
            :data-testid="testid ? `${testid}--clear-all` : undefined"
            @click="onClearAll"
        >
            {{ t('stock-filter-bar-clear-all') }}
            <span :class="filterBarBadge">{{ props.activeCount }}</span>
        </FilterAction>
    </div>
</template>
