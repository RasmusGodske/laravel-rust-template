<script setup lang="ts" generic="TRow extends { id: number | string }">
/**
 * The inside of a picker popover: the search field on top and the list under it, with its
 * loading, failed and empty states and the keyboard. Used by PickerPopover, which wraps it in a
 * Popover (or hands it to PickerInput's popover slot). Mounted only while the popover is open, so
 * it takes focus and asks for the first results as it appears.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Search } from 'lucide-vue-next';
import { Command, CommandInput, CommandItem, CommandList } from '@ui-sdk/vue/command';
import { Button } from '@/stock-components/primitives/Button';
import { Skeleton } from '@/stock-components/primitives/Skeleton';
import { Spinner } from '@/stock-components/primitives/Spinner';
import {
    PICKER_SEARCH_DELAY_MS,
    PICKER_SKELETON_ROWS,
    pickerTruncationNotice,
    type PickerPopoverOption,
    type PickerPopoverResult,
} from './pickerPopoverTypes';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    result: PickerPopoverResult<TRow>;
    selectedId?: number | string | null;
    /** What the search field starts with: the letter that opened the popover, say. */
    initialSearch?: string;
}>();
const t = useInjectedTranslate();


const emit = defineEmits<{
    search: [query: string];
    pick: [row: TRow];
    close: [];
}>();

defineSlots<{
    option(props: { row: TRow; option: PickerPopoverOption }): unknown;
}>();

const query = ref(props.initialSearch ?? '');
const command = ref<{ $el?: HTMLElement } | HTMLElement | null>(null);
const activeIndex = ref(-1);
const commandElement = (): HTMLElement | null => (command.value instanceof HTMLElement ? command.value : (command.value?.$el ?? null));
const searchField = (): HTMLInputElement | null => commandElement()?.querySelector('input') ?? null;

/** A row's key in the list: its id, as text. */
const keyOf = (row: TRow): string => String(row.id);

// A search is on its way while the delay runs and until the host has answered it. Enter pressed
// in that time picks the first row of the answer, not a row of the list about to be replaced.
let delayTimer: ReturnType<typeof setTimeout> | null = null;
const delaying = ref(false);
const awaitingAnswer = ref(false);
const pickFirstRowWhenAnswered = ref(false);

const rows = computed(() => props.result.rows);
const failed = computed(() => props.result.error !== null);
const showSkeleton = computed(() => !failed.value && props.result.loading && rows.value.length === 0);
const showRows = computed(() => !failed.value && rows.value.length > 0);
const showEmpty = computed(() => !failed.value && !props.result.loading && rows.value.length === 0);
const searchingOverRows = computed(() => props.result.loading && rows.value.length > 0);
const truncationNotice = computed(() => (showRows.value ? pickerTruncationNotice(rows.value.length, props.result.total) : null));
const activeKey = computed(() =>
    showRows.value && activeIndex.value >= 0 && rows.value[activeIndex.value] ? keyOf(rows.value[activeIndex.value]) : null,
);

function runSearch(): void {
    cancelDelay();
    awaitingAnswer.value = true;
    emit('search', query.value);

    // A host that starts loading does so while handling the event, so by the next tick the
    // answer is pending. If it is not, the host has nothing to wait for and Enter must not wait.
    void nextTick(() => {
        if (!props.result.loading) {
            answered();
        }
    });
}

function cancelDelay(): void {
    if (delayTimer !== null) {
        clearTimeout(delayTimer);
        delayTimer = null;
    }
    delaying.value = false;
}

function answered(): void {
    awaitingAnswer.value = false;
    if (pickFirstRowWhenAnswered.value) {
        pickFirstRowWhenAnswered.value = false;
        const first = rows.value[0];
        if (first !== undefined) {
            emit('pick', first);
        }
    }
}

function onSearchInput(): void {
    cancelDelay();
    if (query.value === '') {
        runSearch();
        return;
    }
    delaying.value = true;
    delayTimer = setTimeout(runSearch, PICKER_SEARCH_DELAY_MS);
}

function clearSearch(): void {
    query.value = '';
    runSearch();
    searchField()?.focus();
}

/** The SDK's search reports each change of the text; the delay and the host's answer are this panel's. */
function onQueryChange(text: string): void {
    query.value = text;
    onSearchInput();
}

/** The SDK highlighted a row (the keyboard, the pointer): it is the active one. */
function onHighlight(key: string | null): void {
    const index = key === null ? -1 : rows.value.findIndex(row => keyOf(row) === key);
    if (index >= 0) activeIndex.value = index;
}

/** A row was chosen (Enter on the highlighted one, or a press). */
function onAction(key: string): void {
    if (delaying.value || awaitingAnswer.value) {
        pickFirstRowWhenAnswered.value = true;
        return;
    }
    const row = rows.value.find(candidate => keyOf(candidate) === key);
    if (row !== undefined) emit('pick', row);
}

/** The row to start on: the selected one when the list is not narrowed, else the first. */
function startingIndex(): number {
    if (rows.value.length === 0) {
        return -1;
    }
    const selectedIndex = query.value === '' ? rows.value.findIndex(row => row.id === props.selectedId) : -1;
    return selectedIndex >= 0 ? selectedIndex : 0;
}

/**
 * What the SDK's search does not do the way this picker always has: Escape closes the popover (the SDK would first clear
 * the text), Tab closes it, Enter while a search is on its way waits for the answer, and Home and End move the caret in
 * a field with text in it.
 */
function onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
        case 'Escape':
            event.stopPropagation();
            emit('close');
            break;
        case 'Tab':
            emit('close');
            break;
        case 'Enter':
            if (delaying.value || awaitingAnswer.value) {
                event.preventDefault();
                event.stopPropagation();
                pickFirstRowWhenAnswered.value = true;
            }
            break;
        case 'Home':
        case 'End':
            // In a filled field these move the caret, as they do in any text field.
            event.stopPropagation();
            if (query.value === '' && rows.value.length > 0) {
                event.preventDefault();
                activeIndex.value = event.key === 'Home' ? 0 : rows.value.length - 1;
            }
            break;
    }
}

watch(
    rows,
    () => {
        activeIndex.value = startingIndex();
    },
    { immediate: true },
);

watch(
    () => props.result,
    result => {
        if (!result.loading && awaitingAnswer.value) {
            answered();
        }
    },
);

onMounted(() => {
    searchField()?.focus();
    runSearch();
});

onBeforeUnmount(() => {
    cancelDelay();
});
</script>

<template>
    <Command
        ref="command"
        :query="query"
        :value="activeKey"
        :filter="false"
        :autoHighlight="false"
        class="flex w-full flex-col text-sm"
        @query-change="onQueryChange"
        @value-change="onHighlight"
        @action="onAction"
    >
        <div class="relative border-b border-border">
            <Spinner
                v-if="searchingOverRows"
                size="sm"
                :label="t('stock-picker-popover-panel-searching')"
                class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Search v-else aria-hidden="true" class="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <CommandInput
                :aria-label="t('stock-picker-popover-panel-search-by-name')"
                :placeholder="t('stock-picker-popover-panel-search-by-name')"
                class="h-10 w-full border-0 bg-transparent ps-9 pe-3 text-sm text-foreground shadow-none outline-none placeholder:text-muted-foreground focus:border-0 focus:shadow-none focus:ring-0"
                @keydown.capture="onKeydown"
            />
        </div>

        <div v-if="failed" role="alert" class="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <p class="text-foreground">{{ t('stock-picker-popover-panel-couldn-t-load-the-list') }}</p>
            <Button variant="outline" size="sm" @click="runSearch">{{ t('stock-picker-popover-panel-try-again') }}</Button>
        </div>

        <div v-else-if="showSkeleton" aria-hidden="true" class="py-1">
            <div
                v-for="placeholder in PICKER_SKELETON_ROWS"
                :key="placeholder"
                data-testid="picker-popover--skeleton-row"
                class="flex h-10 items-center gap-2.5 px-3"
            >
                <Skeleton class="size-7 rounded-md" />
                <Skeleton class="h-3.5 w-40" />
            </div>
        </div>

        <div v-else-if="showEmpty" class="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <template v-if="query !== ''">
                <p class="text-foreground">{{ t('stock-picker-popover-panel-nothing-matches', { query }) }}</p>
                <Button variant="outline" size="sm" @click="clearSearch">{{ t('stock-picker-popover-panel-clear-search') }}</Button>
            </template>
            <p v-else class="text-foreground">{{ t('stock-picker-popover-panel-nothing-to-choose-from') }}</p>
        </div>

        <CommandList v-show="showRows" :aria-label="t('stock-picker-popover-panel-results')" :aria-busy="result.loading || undefined" class="max-h-[300px] overflow-y-auto py-1">
            <CommandItem
                v-for="(row, index) in rows"
                :key="row.id"
                :value="keyOf(row)"
                :data-picker-row="keyOf(row)"
                :aria-current="row.id === selectedId ? 'true' : undefined"
                class="cursor-pointer"
                @mousemove="activeIndex = index"
            >
                <slot name="option" :row="row" :option="{ query, selected: row.id === selectedId, active: index === activeIndex }" />
            </CommandItem>
        </CommandList>

        <p v-if="truncationNotice" class="border-t border-border px-3 py-2 text-xs text-muted-foreground">
            {{ truncationNotice }}
        </p>
    </Command>
</template>
