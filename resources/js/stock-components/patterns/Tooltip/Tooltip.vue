<script setup lang="ts">
/**
 * Canonical Tooltip pattern — a thin ergonomic wrapper around the UI SDK's tooltip (`@ui-sdk/vue/tooltip`). Bundles
 * Tooltip + TooltipTrigger + TooltipContent + TooltipArrow into a single component so callers write:
 *
 *   <Tooltip content="Field description">
 *     <button type="button">ⓘ</button>
 *   </Tooltip>
 *
 * instead of composing the SDK's parts manually.
 *
 * Props:
 * - `content` (required) — the tooltip text shown on hover/focus.
 * - `side`    (optional) — 'top' | 'right' | 'bottom' | 'left' (default: 'top').
 * - `delayDuration` (optional) — hover delay in ms (default: 200).
 * - `open`    (optional) — `v-model:open` for programmatic control. When omitted,
 *             the SDK manages open state from hover/focus.
 *
 * DO NOT hand-roll tooltip logic. Compose this component.
 */
import type { PropType, VNode } from 'vue';
import { computed, ref, useSlots } from 'vue';
import { Tooltip as SdkTooltip, TooltipArrow, TooltipContent, TooltipTrigger } from '@ui-sdk/vue/tooltip';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

type TooltipSide = 'top' | 'right' | 'bottom' | 'left';

const props = defineProps({
    /** Where the tooltip opens: inside the environment's viewport. */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    content: {
        type: String,
        required: true,
    },
    side: {
        type: String as PropType<TooltipSide>,
        default: 'top',
    },
    delayDuration: {
        type: Number,
        default: 200,
    },
});

/**
 * Two-way open state. Bind with v-model:open for programmatic control.
 * When omitted, the SDK manages open state from hover/focus.
 */
const open = defineModel<boolean | undefined>('open');

/** The gap to the trigger: the 4 px the panel always had, and the arrow's 10 px, which the old tooltip counted on top. */
const TIP_OFFSET = 14;

const slots = useSlots();
const triggerElement = ref<Element | null>(null);

// The trigger is the element the caller gives, as it always was: it carries the SDK's events and the aria that links the hint to it.
// The hint is always a description of the trigger (`aria-describedby`), as it always was: the SDK's own guess would turn it into the trigger's name when it has none.
function renderTrigger(sdkProps: Record<string, unknown>): VNode | null {
    const nodes = slots.default?.() ?? [];
    // The SDK's trigger is a button: `type="button"` is for a button, not for the span or icon a caller may give.
    const forTrigger = Object.fromEntries(Object.entries(sdkProps).filter(([name]) => name !== 'type'));
    const isButton = nodes.some(node => node.type === 'button');

    return cloneSdkTrigger(nodes, isButton ? sdkProps : forTrigger, { 'data-slot': 'tooltip-trigger' }, element => {
        triggerElement.value = element;
        if (element) nameUnnamedTrigger(element);
    });
}

/**
 * A trigger the caller left unnamed (a `<span tabindex="0">` around a disabled button, the way a blocked action shows its
 * reason; or a component whose root is a list item around a link) has no name for a screen reader, so the SDK warns. It is
 * named by what it wraps (the label of the control inside, else its text). A list item keeps its role; any other
 * element becomes a group. A trigger the caller named or gave a role is left as it is.
 */
function nameUnnamedTrigger(element: Element): void {
    const inner = element.querySelector('[aria-label], img[alt]');
    const text = (inner?.getAttribute('aria-label') ?? inner?.getAttribute('alt'))?.trim() || element.textContent?.trim();
    if (element.matches('button, a[href], [role], [aria-label], [aria-labelledby]') || !text) return;
    if (element.localName !== 'li') element.setAttribute('role', 'group');
    element.setAttribute('aria-label', text);
}

// A component of its own with one identity for the life of this one: a new object each render would mount the trigger afresh every time.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

const hasTrigger = computed(() => Boolean(slots.default));
</script>

<template>
    <SdkTooltip :open="open" :delay="delayDuration" type="description" @open-change="(next: boolean) => (open = next)">
        <TooltipTrigger v-if="hasTrigger">
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </TooltipTrigger>
        <TooltipContent
            inline
            :container="props.componentEnvironment.viewport ?? undefined"
            data-slot="tooltip-content"
            :side="side"
            :sideOffset="TIP_OFFSET"
            class="bg-primary text-primary-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 pointer-events-auto z-popover w-fit rounded-md px-3 py-1.5 text-xs text-balance"
        >
            {{ content }}
            <TooltipArrow
                class="bg-primary fill-primary z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] data-[side=top]:top-full data-[side=bottom]:bottom-full data-[side=bottom]:translate-y-[calc(50%_+_2px)] data-[side=left]:left-full data-[side=left]:translate-x-[calc(-50%_-_2px)] data-[side=left]:translate-y-0 data-[side=right]:right-full data-[side=right]:translate-x-[calc(50%_+_2px)] data-[side=right]:translate-y-0"
            />
        </TooltipContent>
    </SdkTooltip>
</template>
