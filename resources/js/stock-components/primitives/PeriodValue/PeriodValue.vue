<script setup lang="ts">
/**
 * PeriodValue — the leaf node of the timeline component family.
 *
 * Renders ONE period's opaque value in a position-agnostic, container-filling
 * cell. It knows nothing about placement, scale, or neighbours — those are
 * TimelineLane's concerns.
 *
 * It deliberately takes NO date boundaries. Dates would only tell it where the
 * period sits and whether it runs past the visible window, which is placement
 * and scale — TimelineLane's job, and TimelineLane already renders the
 * open-ended affordance itself (continuesStart/continuesEnd: windowing and clipping live in the lane). This
 * component previously declared `from`/`to` and never read them.
 *
 * Props
 * -----
 * - `value`: opaque — rendered by the CONSUMER via the default slot.
 * - `joinStart` / `joinEnd` (default false): when true the corresponding edge
 *   is square (the adjacent period is flush); when false the edge is rounded.
 * - `selected` (default false): renders a selection ring (semantic ring tokens).
 * - `tone` (optional): fills the cell by period state (current / scheduled /
 *   past / editing) with semantic intent tokens; a `changeKind` takes precedence.
 *
 * Slots
 * -----
 * - `default`: the value content (caller decides how to render the value).
 * - `#tooltip`: hover content. When the slot is provided the cell is wrapped in
 *   the shadcn tooltip primitives from `@/Components/ui/tooltip` — NO import of
 *   the Tooltip *pattern* (`design-system/patterns/Tooltip`), which is forbidden
 *   by the isolation rule (ARCHITECTURE.md §3). When the slot is empty no tooltip
 *   element is rendered at all (zero overhead).
 *
 * Emits
 * -----
 * - `click`: forwarded from the root button element (MouseEvent).
 */
import type { PropType } from 'vue';
import { mergeProps, useSlots } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import type { ChangeKind, PeriodTone } from '@/stock-components/lib/timeline';
import { cn } from '@/stock-components/lib/cn';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/stock-components/ui/tooltip';
import {
    periodValueBase,
    periodValueHover,
    periodValueRoundedEnd,
    periodValueRoundedStart,
    periodValueSelected,
    periodValueSquareEnd,
    periodValueSquareStart,
    periodValueVariantUnchanged,
    periodValueVariantAdded,
    periodValueVariantValueChanged,
    periodValueVariantRemoved,
    periodValueVariantTruncated,
    periodValueToneCurrent,
    periodValueToneScheduled,
    periodValueTonePast,
    periodValueToneEditing,
} from './periodValue.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /**
     * The period's value — opaque to PeriodValue; the consumer renders it via
     * the default slot. Passed as a prop so consumers can inspect it if needed.
     */
    value: {
        type: null as unknown as PropType<unknown>,
        default: undefined,
    },
    /**
     * When true the left (start) edge is square — the adjacent period is flush.
     * When false (default) the left edge is rounded.
     */
    joinStart: {
        type: Boolean,
        default: false,
    },
    /**
     * When true the right (end) edge is square — the adjacent period is flush.
     * When false (default) the right edge is rounded.
     */
    joinEnd: {
        type: Boolean,
        default: false,
    },
    /**
     * Selection state — renders a semantic ring affordance around the cell.
     * Uses `ring-ring` and `border-ring` tokens (never raw palette).
     */
    selected: {
        type: Boolean,
        default: false,
    },
    /**
     * Change classification for diff rendering. When provided, applies a
     * semantic intent fill (added → success-subtle, value-changed →
     * warning-subtle, removed → destructive-subtle, truncated → info-subtle,
     * unchanged → neutral-subtle). When omitted the default neutral fill is used.
     */
    changeKind: {
        type: String as PropType<ChangeKind>,
        default: undefined,
    },
    /**
     * Period-state fill for read-only timelines. Ignored when `changeKind` is set.
     */
    tone: {
        type: String as PropType<PeriodTone>,
        default: undefined,
    },
    /** Draws none of the period's own classes; the caller's `class` is all there is. */
    bare: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits<{
    click: [event: MouseEvent];
}>();

const slots = useSlots();

/** The classes of the period, none when it styles itself. */
function periodClasses(): string {
    if (props.bare) return '';
    return cn(
        periodValueBase,
        changeKindClass(props.changeKind) ?? toneClass(props.tone),
        periodValueHover,
        props.joinStart ? periodValueSquareStart : periodValueRoundedStart,
        props.joinEnd ? periodValueSquareEnd : periodValueRoundedEnd,
        props.selected && periodValueSelected,
    );
}

const hasTooltip = () => !!slots.tooltip;

/**
 * Resolve the semantic variant class for the given changeKind.
 * Returns undefined when no changeKind is set (falls back to base fill).
 */
function changeKindClass(kind: ChangeKind | undefined): string | undefined {
    if (kind === undefined) return undefined;
    const map: Record<ChangeKind, string> = {
        unchanged: periodValueVariantUnchanged,
        added: periodValueVariantAdded,
        'value-changed': periodValueVariantValueChanged,
        removed: periodValueVariantRemoved,
        truncated: periodValueVariantTruncated,
    };
    return map[kind];
}

/** Resolve the semantic fill class for a tone; undefined when no tone is set. */
function toneClass(tone: PeriodTone | undefined): string | undefined {
    if (tone === undefined) return undefined;
    const map: Record<PeriodTone, string> = {
        current: periodValueToneCurrent,
        scheduled: periodValueToneScheduled,
        past: periodValueTonePast,
        editing: periodValueToneEditing,
    };
    return map[tone];
}
</script>

<template>
    <!-- When a #tooltip slot is provided, wrap the cell in shadcn tooltip primitives.
         Primitives MAY import ui/ (ARCHITECTURE.md §3 — same layer as NavItem does).
         We do NOT import patterns/Tooltip — that would violate the isolation boundary.
         The cell is the UI SDK's button, drawn as the native one it was (its #render slot), so the click handlers of the
         tooltip and of this component land on the element itself, where several can live. -->
    <TooltipProvider v-if="hasTooltip()">
        <Tooltip>
            <TooltipTrigger asChild>
                <SdkButton>
                    <template #render="{ props: sdkProps }">
                        <button
                            v-bind="mergeProps(sdkProps, $attrs)"
                            type="button"
                            data-slot="tooltip-trigger"
                            :class="periodClasses()"
                            :aria-pressed="selected || undefined"
                            @click="emit('click', $event)"
                        >
                            <slot />
                        </button>
                    </template>
                </SdkButton>
            </TooltipTrigger>
            <TooltipContent :componentEnvironment="componentEnvironment">
                <slot name="tooltip" />
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>

    <!-- No tooltip — render a plain button (no tooltip overhead). -->
    <SdkButton v-else>
        <template #render="{ props: sdkProps }">
            <button
                v-bind="mergeProps(sdkProps, $attrs)"
                type="button"
                :data-slot="undefined"
                :class="periodClasses()"
                :aria-pressed="selected || undefined"
                @click="emit('click', $event)"
            >
                <slot />
            </button>
        </template>
    </SdkButton>
</template>
