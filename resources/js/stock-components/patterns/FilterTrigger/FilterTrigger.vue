<script setup lang="ts">
/**
 * Canonical FilterTrigger pattern — the shared chip-and-popover shell every
 * filter control is built on.
 *
 * Renders a compact chip button (label · summary · optional clear × · chevron)
 * that opens a Popover holding the filter's body (default slot). The shell owns
 * all chip chrome and open/close; each filter supplies only its popover body, a
 * `summary` string, and the `active` flag.
 *
 * Open state is uncontrolled by default (drop one anywhere and it just works)
 * and controllable via v-model:open. Inside a FilterBar it auto-coordinates
 * single-open through an injected context — no wiring at the call site.
 */
import type { PropType } from 'vue';
import { computed, inject } from 'vue';
import { ChevronDown, X } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { Popover } from '@/stock-components/primitives/Popover';
import FilterAction from './FilterAction.vue';
import { filterBarContextKey } from './filter-trigger.context';
import {
    filterTriggerBase,
    filterTriggerInactive,
    filterTriggerActive,
    filterTriggerOpen,
    filterTriggerLabel,
    filterTriggerPlaceholder,
    filterTriggerSummary,
    filterTriggerChevron,
    filterTriggerClear,
} from './filter-trigger.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /** The dimension name, always shown ("Status", "Amount"). */
    label: { type: String, required: true },
    /** Accessible name of the chip button when it should differ from `label` ("Filter by status"); defaults to `label`. */
    ariaLabel: { type: String, default: undefined },
    /** Current-selection text shown when active ("Active +1", "> 1,000 DKK"). */
    summary: { type: String, default: undefined },
    /** Shown (muted) when there is no selection. */
    placeholder: { type: String, default: 'Any' },
    /** Whether a selection is set — drives active styling + the clear ×. */
    active: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** Required test id; inner elements derive from it. */
    testid: { type: String, required: true },
    /** Width/layout override for the popover panel, e.g. 'w-72'. */
    contentClass: { type: String, default: undefined },
    align: { type: String as PropType<'start' | 'center' | 'end'>, default: 'start' },
});
const t = useTranslate(() => props.componentEnvironment);

/** Uncontrolled by default; bindable via v-model:open. */
const openModel = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    clear: [];
}>();

// One-at-a-time coordination when inside a FilterBar; null when standalone.
const barContext = inject(filterBarContextKey, null);
const selfId = Symbol('filter-trigger');

const open = computed<boolean | undefined>({
    get: () => (barContext ? barContext.isOpen(selfId) : openModel.value),
    set: value => {
        if (barContext) {
            barContext.setOpen(selfId, Boolean(value));
        } else {
            openModel.value = value;
        }
    },
});

const hasSummary = computed(() => props.active && props.summary != null && props.summary !== '');
const displaySummary = computed(() => (hasSummary.value ? props.summary : props.placeholder));
const summaryClass = computed(() => (hasSummary.value ? filterTriggerSummary : filterTriggerPlaceholder));

const onClear = (): unknown => emit('clear');
</script>

<template>
    <Popover :componentEnvironment="componentEnvironment" v-model:open="open" :align="align" :contentClass="contentClass">
        <template #trigger>
            <button
                type="button"
                :disabled="disabled"
                :aria-label="ariaLabel ?? label"
                :data-testid="`${testid}--trigger`"
                :class="cn(filterTriggerBase, active ? filterTriggerActive : filterTriggerInactive, open && filterTriggerOpen)"
            >
                <span :class="filterTriggerLabel">{{ label }}</span>
                <span :class="summaryClass">{{ displaySummary }}</span>

                <FilterAction
                    v-if="active"
                    as="span"
                    :aria-label="t('stock-filter-trigger-clear', { label })"
                    :data-testid="`${testid}--clear`"
                    :class="filterTriggerClear"
                    @click.stop="onClear"
                    @keydown.enter.stop
                    @keydown.space.stop
                >
                    <X class="size-2.5" aria-hidden="true" />
                </FilterAction>

                <ChevronDown :class="cn(filterTriggerChevron, open && 'rotate-180')" aria-hidden="true" />
            </button>
        </template>

        <slot />
    </Popover>
</template>
