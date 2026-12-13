<script setup lang="ts" generic="TRow extends { id: number | string }">
/**
 * Canonical PickerPopover pattern — search and the list for picking one record. Any button opens
 * it (`#trigger`). Inside it: a search field with focus, rows drawn by the entity (`#option`,
 * normally a PickerOption), and the loading, failed and empty states and the keyboard.
 *
 * Pure and fetch-free: it takes the `result` a list query returns and emits `search` as the person
 * types, so a `use<Entity>ListQuery` composable plugs straight in; the connected entity version
 * fetches. It emits `pick` with the whole record, not only its id, and closes. It never decides
 * which records a person may see — the host passes a result that is already limited.
 *
 * Without `#trigger` it renders only the search and list, for placing inside PickerInput's
 * `#popover` slot, which supplies the popover around it. Bind the same `v-model:open` to both so
 * picking closes it.
 */
import { Popover } from '@/stock-components/primitives/Popover';
import PickerPopoverPanel from './PickerPopoverPanel.vue';
import type { PickerPopoverOption, PickerPopoverResult } from './pickerPopoverTypes';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

defineProps<{
    componentEnvironment: ComponentEnvironment;
    result: PickerPopoverResult<TRow>;
    /** The record already chosen: ticked in the list and in view when it opens. */
    selectedId?: number | string | null;
    /** What the search field starts with when it opens. */
    initialSearch?: string;
}>();

const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    search: [query: string];
    pick: [row: TRow];
}>();

defineSlots<{
    trigger?(): unknown;
    option(props: { row: TRow; option: PickerPopoverOption }): unknown;
}>();

function pick(row: TRow): void {
    emit('pick', row);
    open.value = false;
}
</script>

<template>
    <Popover :componentEnvironment="componentEnvironment" v-if="$slots.trigger" v-model:open="open" contentClass="w-80" initialFocus="input">
        <template #trigger>
            <slot name="trigger" />
        </template>

        <PickerPopoverPanel
            :result="result"
            :selectedId="selectedId"
            :initialSearch="initialSearch"
            @search="emit('search', $event)"
            @pick="pick"
            @close="open = false"
        >
            <template #option="slotProps">
                <slot name="option" v-bind="slotProps" />
            </template>
        </PickerPopoverPanel>
    </Popover>

    <PickerPopoverPanel
        v-else
        :result="result"
        :selectedId="selectedId"
        :initialSearch="initialSearch"
        @search="emit('search', $event)"
        @pick="pick"
        @close="open = false"
    >
        <template #option="slotProps">
            <slot name="option" v-bind="slotProps" />
        </template>
    </PickerPopoverPanel>
</template>
