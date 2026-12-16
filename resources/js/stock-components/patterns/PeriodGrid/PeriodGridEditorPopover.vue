<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * PeriodGridEditorPopover — the frame both PeriodGrid editors share, internal to
 * PeriodGrid: a popover next to the buckets being edited, with a title, an
 * optional "Was …" line, a close button, and "Back to <bucket>" while those
 * buckets are scrolled out of view.
 *
 * Escape, the close button and a click outside the grid close it. A press on
 * the lanes doesn't count as outside: the lane decides (another bucket opens its
 * own editor, a shift-click extends this one). The editor's first input takes
 * focus when it opens; when it closes, focus goes back to the cell it was
 * opened from (the popover has no trigger of its own to return to).
 */
import type { PropType } from 'vue';
import { computed, inject } from 'vue';
import { ArrowLeft, ArrowRight, X } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import { Popover, PopoverAnchor, PopoverContent } from '@/stock-components/ui/popover';
import { periodGridEditor, periodGridEditorHeader, periodGridEditorHeading, periodGridEditorTitle, periodGridEditorWas } from './periodGrid.styles';
import { periodGridRangeSpan, type PeriodGridRange } from './periodGridEditing';
import { periodGridEditingKey } from './usePeriodGridEditing';
import { periodGridViewKey } from './usePeriodGridScroll';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/generated';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /** The editor's name ("Monthly hours target"), also the dialog's accessible name. */
    title: {
        type: String,
        required: true,
    },
    /** "Was 6.000 / 6.500" when the buckets already hold unsaved changes. */
    was: {
        type: String as PropType<string | null>,
        default: null,
    },
    /** The buckets being edited, for "Back to …". */
    range: {
        type: Object as PropType<PeriodGridRange>,
        required: true,
    },
    /** The bucket "Back to …" names. */
    backTo: {
        type: String,
        required: true,
    },
    /** Width and spacing of this editor's panel. */
    panelClass: {
        type: String,
        required: true,
    },
});
const t = useTranslate(() => props.componentEnvironment);


/** How far (px) into the view the edited buckets must reach to count as in view. */
const IN_VIEW_MARGIN = 8;

const editing = inject(periodGridEditingKey);
const view = inject(periodGridViewKey);

if (!editing || !view) {
    throw new Error('PeriodGridEditorPopover renders only inside a PeriodGrid');
}

const span = computed(() => periodGridRangeSpan(props.range, editing.scale.value));

/** Which way the edited buckets are, when they are out of view. */
const away = computed<'left' | 'right' | null>(() => {
    const { start, end } = view.value;

    if (end <= start) {
        return null;
    }

    if (span.value.x1 < start + IN_VIEW_MARGIN) {
        return 'left';
    }

    return span.value.x0 > end - IN_VIEW_MARGIN ? 'right' : null;
});

function handleOpenChange(open: boolean): void {
    if (!open) {
        editing!.close();
    }
}

/** Presses on the lanes are the lanes' business, not a click outside. */
function keepForLanes(event: Event): void {
    const target = (event as CustomEvent<{ originalEvent: Event }>).detail?.originalEvent?.target ?? event.target;

    if (target instanceof Node && editing!.viewport.value?.contains(target)) {
        event.preventDefault();
    }
}

/** The popover has no trigger to return to; hand the keyboard back to the cell the editor came from. */
function returnFocus(event: Event): void {
    event.preventDefault();
    editing!.restoreFocus();
}

function focusFirstInput(event: Event): void {
    // The focus scope announces itself on the panel; focus the input instead of the first button.
    event.preventDefault();
    editing!.editorPanel.value = event.target as HTMLElement | null;
    editing!.editorPanel.value?.querySelector<HTMLInputElement>('input')?.focus();
}
</script>

<template>
    <Popover :open="true" @update:open="handleOpenChange">
        <PopoverAnchor :reference="editing.editorAnchor.value ?? undefined" />
        <PopoverContent
            :componentEnvironment="componentEnvironment"
            side="bottom"
            align="start"
            :sideOffset="4"
            :class="[periodGridEditor, panelClass]"
            :aria-label="title"
            role="dialog"
            data-testid="period-grid--editor"
            @openAutoFocus="focusFirstInput"
            @closeAutoFocus="returnFocus"
            @interactOutside="keepForLanes"
        >
            <div :class="periodGridEditorHeader">
                <div :class="periodGridEditorHeading">
                    <span :class="periodGridEditorTitle">{{ title }}</span>
                    <span v-if="was" :class="periodGridEditorWas">{{ was }}</span>
                </div>
                <Button variant="ghost" size="icon-sm" :aria-label="t('stock-period-grid-editor-popover-close')" @click="editing.close()">
                    <X aria-hidden="true" />
                </Button>
            </div>
            <div v-if="away">
                <Button variant="outline" size="sm" @click="editing.scrollTo(span.x0)">
                    <ArrowLeft :class="directionalIcon" v-if="away === 'left'" aria-hidden="true" />
                    <ArrowRight :class="directionalIcon" v-else aria-hidden="true" />
                    {{ t('stock-period-grid-editor-popover-back-to', { place: backTo }) }}
                </Button>
            </div>
            <slot />
        </PopoverContent>
    </Popover>
</template>
