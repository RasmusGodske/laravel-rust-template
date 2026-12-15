<script setup lang="ts">
/**
 * TablePanelSelectionBar — the conventional bulk-selection row for a TablePanel:
 * a left-aligned "N selected" count with a built-in "Clear selection" affordance,
 * and a right-aligned slot for the bulk action buttons (Bulk edit, Approve,
 * Delete…) that vary per table.
 *
 * A convenience sub-pattern so every index table's selection UI is one component,
 * not a hand-rolled bar per page. Drop it in TablePanel's `#selection` slot,
 * guarded by `v-if="selectedCount > 0"` so the panel's selection row only appears
 * while rows are selected.
 *
 * Zero business knowledge — `count` is the number selected, `itemLabel` an
 * optional noun for the count text; the parent owns the selection state, the
 * clear behaviour, and the actions.
 */
import { computed } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    /** Number of selected rows — drives the "N selected" summary. */
    count: {
        type: Number,
        required: true,
    },
    /** Optional singular noun — "user" renders "3 users selected" (naive plural). */
    itemLabel: {
        type: String,
        default: undefined,
    },
});
const t = useInjectedTranslate();


const emit = defineEmits<{
    clear: [];
}>();

function pressClear(): void {
    emit('clear');
}

const summary = computed<string>(() => {
    if (props.itemLabel === undefined) {
        return `${props.count} selected`;
    }
    const noun = props.count === 1 ? props.itemLabel : `${props.itemLabel}s`;
    return `${props.count} ${noun} selected`;
});
</script>

<template>
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-4">
            <span class="text-sm font-medium text-foreground">{{ summary }}</span>
            <SdkButton>
                <template #render="{ props: sdkProps }">
                    <button
                        v-bind="sdkProps"
                        type="button"
                        :data-slot="undefined"
                        class="text-sm font-medium text-primary hover:underline"
                        :onClick="pressClear"
                    >
                        {{ t('stock-table-panel-selection-bar-clear-selection') }}
                    </button>
                </template>
            </SdkButton>
        </div>
        <div class="flex items-center gap-2">
            <slot />
        </div>
    </div>
</template>
