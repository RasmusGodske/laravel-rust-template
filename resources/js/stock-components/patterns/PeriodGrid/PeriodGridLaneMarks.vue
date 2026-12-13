<script setup lang="ts">
/**
 * PeriodGridLaneMarks — what editing draws over one lane, internal to PeriodGrid:
 * a dashed outline around each changed span, the buckets an open editor (or a
 * drag) covers with a handle at either end, and a ring around the change the
 * changes bar stepped to.
 *
 * It reads the grid's editing state itself (`periodGridEditingKey`) and works
 * out only its own row's marks, so a drag or a selection re-renders the one lane
 * it is in, never the cells. The covered buckets and the ring are the elements
 * the editor and the step card sit next to.
 */
import { computed, inject } from 'vue';
import PeriodGridHandle from './PeriodGridHandle.vue';
import {
    periodGridChangeOutline,
    periodGridHandle,
    periodGridHandleEnd,
    periodGridHandleStart,
    periodGridLaneMarks,
    periodGridSelection,
    periodGridStepRing,
} from './periodGrid.styles';
import { periodGridRangeSpan, type PeriodGridRange } from './periodGridEditing';
import { periodGridEditingKey } from './usePeriodGridEditing';

const props = defineProps({
    rowKey: {
        type: String,
        required: true,
    },
});

const editing = inject(periodGridEditingKey);

if (!editing) {
    throw new Error('PeriodGridLaneMarks renders only inside a PeriodGrid');
}

type Span = { x0: number; x1: number };

/** The spans of this row's changes; the same array while they don't move, so the lane isn't redrawn. */
const outlines = computed((previous?: Span[]) => {
    const spans = editing.rowChanges(props.rowKey).map(change => periodGridRangeSpan(change, editing.scale.value));

    return previous && sameSpans(previous, spans) ? previous : spans;
});

/** The buckets an open editor or a drag covers in this row, and whether it has handles. */
const selection = computed(() => {
    const drag = editing.drag.value;
    const open = editing.editor.value;

    if (drag?.rowKey === props.rowKey) {
        return { ...spanOf(drag.range), handles: false };
    }

    if (open?.rowKey !== props.rowKey) {
        return null;
    }

    if (open.kind === 'parts') {
        return { ...spanOf(open.bucket), handles: false };
    }

    return { ...spanOf(open.range), handles: editing.canEdit.value };
});

const ring = computed(() => {
    const change = editing.step.value?.change;

    return change?.rowKey === props.rowKey ? spanOf(change) : null;
});

function spanOf(range: PeriodGridRange): Span {
    return periodGridRangeSpan(range, editing!.scale.value);
}

function sameSpans(a: Span[], b: Span[]): boolean {
    return a.length === b.length && a.every((span, i) => span.x0 === b[i]!.x0 && span.x1 === b[i]!.x1);
}

const target = computed(() => {
    const aimed = editing.pointerTarget.value;

    return aimed?.rowKey === props.rowKey ? aimed.x : null;
});

function anchorTarget(el: unknown): void {
    editing!.pointerTargetElement.value = (el as HTMLElement | null) ?? null;
}

function anchorEditor(el: unknown): void {
    editing!.editorAnchor.value = (el as HTMLElement | null) ?? null;
}

function anchorStep(el: unknown): void {
    editing!.stepAnchor.value = (el as HTMLElement | null) ?? null;
}
</script>

<template>
    <div :class="periodGridLaneMarks">
        <div
            v-for="(span, i) in outlines"
            :key="i"
            :class="periodGridChangeOutline"
            :style="{ left: `${span.x0}px`, width: `${span.x1 - span.x0}px` }"
            aria-hidden="true"
        />
        <div
            v-if="ring"
            :ref="anchorStep"
            :class="periodGridStepRing"
            :style="{ left: `${ring.x0}px`, width: `${Math.max(8, ring.x1 - ring.x0)}px` }"
            aria-hidden="true"
        />
        <span v-if="target !== null" :ref="anchorTarget" class="absolute top-1/2 size-px" :style="{ left: `${target}px` }" aria-hidden="true" />
        <template v-if="selection">
            <div
                :ref="anchorEditor"
                :class="periodGridSelection"
                data-testid="period-grid--selection"
                :style="{ left: `${selection.x0 + 1}px`, width: `${selection.x1 - selection.x0 - 2}px` }"
                aria-hidden="true"
            />
            <template v-if="selection.handles">
                <PeriodGridHandle side="start" :class="[periodGridHandle, periodGridHandleStart]" :style="{ left: `${selection.x0}px` }" />
                <PeriodGridHandle side="end" :class="[periodGridHandle, periodGridHandleEnd]" :style="{ left: `${selection.x1}px` }" />
            </template>
        </template>
    </div>
</template>
