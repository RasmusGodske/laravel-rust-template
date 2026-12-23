<script lang="ts">
// Which popover was opened last, across all of them (see focusAfterClose below).
let popoverCount = 0;
let newestOpenedId = 0;
</script>

<script setup lang="ts">
/**
 * Canonical Popover primitive.
 *
 * Built on the UI SDK's Popover (`@ui-sdk/vue/popover`). The panel renders inline into the component environment's
 * viewport, on the popover layer, so a preview clips it. Click-outside
 * and Escape dismissal, and focus (in on open, back to the trigger on close), are the SDK's.
 *
 * API:
 *   #trigger slot — the element you provide becomes the accessible trigger.
 *   #anchor slot  — the panel is placed
 *                   against this element instead of the trigger. For a panel
 *                   opened from somewhere else (a menu item) via v-model:open,
 *                   which has no trigger of its own to sit next to.
 *   default slot  — content rendered inside PopoverContent.
 *   v-model:open  — optional two-way open state for programmatic control.
 *   closeOnInteractOutside — false keeps the panel open on a click or focus
 *                   outside it; Escape and the panel's own buttons still close it.
 *
 * Use this canonical instead of raw `ui/popover` for all new popovers.
 */
import type { PropType, VNode } from 'vue';
import { Comment, Fragment, computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue';
import { Popover as SdkPopover, PopoverContent, PopoverTrigger } from '@ui-sdk/vue/popover';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';
import { waitUntilFoundInPage as waitFor } from '@/stock-components/lib/waitUntilFoundInPage';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';

type PopoverSide = 'top' | 'right' | 'bottom' | 'left';
type PopoverAlign = 'start' | 'center' | 'end';

const props = defineProps({
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /**
     * Which side of the trigger the content appears on.
     */
    side: {
        type: String as PropType<PopoverSide>,
        default: 'bottom',
    },
    /**
     * Alignment of the content relative to the trigger.
     */
    align: {
        type: String as PropType<PopoverAlign>,
        default: 'start',
    },
    /**
     * Offset in pixels between trigger and content.
     */
    sideOffset: {
        type: Number,
        default: 4,
    },
    /**
     * Optional CSS class(es) applied to the content panel for width/layout overrides.
     * E.g. 'w-80' or 'w-[320px]'. Use sparingly; prefer default sizing.
     */
    contentClass: {
        type: String,
        default: undefined,
    },
    /**
     * Whether a click or focus outside the panel closes it. Turn it off for a
     * panel with its own Apply/Cancel that is opened from a menu item: the menu
     * hands focus back to its trigger as it closes, which would otherwise close
     * the panel the moment it opens.
     */
    closeOnInteractOutside: {
        type: Boolean,
        default: true,
    },
    /** Where focus goes when the panel opens: `auto` (the SDK's), or a CSS selector for the field to start in ("input" for a panel that is a search). */
    initialFocus: {
        type: String,
        default: undefined,
    },
});

const open = defineModel<boolean | undefined>('open');
/**
 * Two-way open state. Bind with v-model:open for programmatic control.
 * When omitted, the popover keeps its own state.
 */
const popoverId = ++popoverCount;
const ownOpen = ref(false);
const isOpen = computed(() => open.value ?? ownOpen.value);

function onOpenChange(next: boolean): void {
    if (next) newestOpenedId = popoverId;
    ownOpen.value = next;
    open.value = next;
}

// With `closeOnInteractOutside` off the SDK keeps the panel open on an outside press and says so; Escape still closes it.
function onDismissAttempt(details: { reason: string }): void {
    if (details.reason === 'escape-key') onOpenChange(false);
}

const triggerElement = ref<Element | null>(null);
const content = ref<{ $el?: Element } | null>(null);
const anchorElement = ref<Element | null>(null);

// The panel renders into the environment's viewport, outside the section, form or composite it was opened from, and is placed against its
// trigger there. (It is not `inline`: the SDK reads that as "draw it where it stands", which put the options of a filter in the filter's own
// row, growing the row and hiding them from the trigger they belong to.)
// Opened from inside a dialog it goes into that dialog instead, so its list is drawn in the dialog and never behind it,
// whatever the dialog does to the rest of the page (Modal.pickers.test.ts holds this for every picker).
const portalTarget = computed(() => overlayContainer(triggerElement.value ?? anchorElement.value, props.componentEnvironment));

const slots = useSlots();

function renderTrigger(sdkProps: Record<string, unknown>): VNode | null {
    const nodes = slots.trigger?.() ?? [];
    // A trigger that carries an id of its own (a form control a label points at) keeps it: the SDK's would replace it.
    const ownId = firstElementNode(nodes)?.props?.id as string | undefined;

    return cloneSdkTrigger(nodes, sdkProps, { ...(ownId ? { id: ownId } : {}) }, element => (triggerElement.value = element));
}

function firstElementNode(nodes: VNode[]): VNode | null {
    for (const node of nodes) {
        if (node.type === Comment) continue;
        if (node.type === Fragment) {
            const inner = firstElementNode((node.children as VNode[]) ?? []);
            if (inner) return inner;
            continue;
        }
        return node;
    }

    return null;
}

// A component of its own with one identity for the life of this one: a new object each render would make Vue mount the trigger afresh every time, losing its focus.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

// Focus goes back to the trigger when the panel closes, but not when another popover has opened since (a filter that
// opens as the one beside it closes): the focus that one took must stay where it is.
watch(isOpen, nowOpen => {
    if (nowOpen) newestOpenedId = popoverId;
});

/** The document this popover is drawn in, found from its environment's viewport or its trigger. */
function ownerDocument(): Document | null {
    return props.componentEnvironment.viewport?.ownerDocument ?? triggerElement.value?.ownerDocument ?? null;
}

function focusAfterClose(): HTMLElement | null {
    if (newestOpenedId === popoverId && triggerElement.value instanceof HTMLElement) return triggerElement.value;

    // Where it is already: the SDK reads a missing element as "the trigger".
    const page = ownerDocument();

    return page?.activeElement instanceof HTMLElement ? page.activeElement : (page?.body ?? null);
}

// The element a panel with no trigger sits against: what the #anchor slot renders.
const AnchorNode = () => cloneSdkTrigger(slots.anchor?.() ?? [], { ref: () => undefined }, {}, element => (anchorElement.value = element));

/** The first thing in a panel a person can use. */
const FIRST_USABLE = 'input:not([type="hidden"]), button:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])';

/** Where focus goes in a panel that is rendered open: what the caller said, else the first usable control. `none` and `content` leave it alone. */
const focusSelector = computed(() =>
    props.initialFocus === 'none' || props.initialFocus === 'content'
        ? null
        : props.initialFocus === 'auto'
          ? FIRST_USABLE
          : (props.initialFocus ?? FIRST_USABLE),
);

/**
 * The open panel. It is drawn in the environment's viewport, not where the popover stands, so it is found there: the element the trigger says
 * it controls, else the panel that names the trigger as its label, else (the trigger is not known yet, or there is none) the newest panel
 * in the page, which is the one that was just opened.
 */
function panelElement(): Element | null {
    const page = ownerDocument();
    const controlled = triggerElement.value?.getAttribute('aria-controls');
    if (controlled) return page?.getElementById(controlled) ?? null;
    const triggerId = triggerElement.value?.id;
    const labelled = triggerId ? page?.querySelector(`[data-slot="popover-content"][aria-labelledby="${triggerId}"]`) : null;
    if (labelled) return labelled;
    const panels = page?.querySelectorAll('[data-slot="popover-content"]');

    return panels?.length ? panels[panels.length - 1] : null;
}

// The SDK moves focus into a panel that is opened (by the trigger, or by the model afterwards) but, by its own rule
// ("rendered open: nowhere"), not into one that is already open when the popover mounts (a `v-model:open` that starts
// true), and it offers no hook for that case: focus is moved here, as it always was.
// The wait for the panel ends with the popover: nothing may poll the page after it is gone (or after the test that
// mounted it has torn its document down).
const focusWait = new AbortController();
onBeforeUnmount(() => focusWait.abort());
// ... and with the panel: a popover closed before its control appeared has nothing to focus.
watch(isOpen, nowOpen => {
    if (!nowOpen) focusWait.abort();
});

onMounted(async () => {
    if (!isOpen.value) return;
    // The panel is drawn a moment after the popover mounts: wait for the control, up to half a second.
    const selector = focusSelector.value;
    const page = ownerDocument();
    if (selector === null || page === null) return;
    const control = await waitFor(() => panelElement()?.querySelector<HTMLElement>(selector) ?? null, 500, {
        signal: focusWait.signal,
        document: page,
    });
    if (!focusWait.signal.aborted) control?.focus();
});

const contentClasses = computed(() =>
    cn(
        'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 pointer-events-auto z-popover w-72 rounded-md border p-4 shadow-md origin-(--reka-popover-content-transform-origin) outline-hidden',
        'bg-popover text-popover-foreground border-border shadow-lg rounded-lg p-0',
        props.contentClass,
    ),
);
</script>

<template>
    <SdkPopover
        :open="isOpen"
        :container="portalTarget"
        :dismissible="props.closeOnInteractOutside"
        @open-change="onOpenChange"
        @dismiss-attempt="onDismissAttempt"
    >
        <PopoverTrigger v-if="$slots.trigger">
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </PopoverTrigger>
        <AnchorNode v-if="$slots.anchor" />
        <PopoverContent
            ref="content"
            data-slot="popover-content"
            :side="props.side"
            :align="props.align"
            :sideOffset="props.sideOffset"
            :anchor="$slots.anchor ? anchorElement : undefined"
            :initialFocus="props.initialFocus"
            :finalFocus="focusAfterClose"
            :class="contentClasses"
        >
            <slot />
        </PopoverContent>
    </SdkPopover>
</template>
