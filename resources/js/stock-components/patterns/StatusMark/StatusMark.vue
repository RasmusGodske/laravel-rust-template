<script setup lang="ts">
/**
 * Canonical StatusMark pattern: a small solid mark that says "look here" (a warning, an error, a note, a success),
 * placed right beside the thing it is about. With a `message` it shows it on hover or focus (the stock Tooltip);
 * without one it is the mark alone and the caller's text says the rest.
 *
 * It knows nothing about what it marks. Axes:
 * - `intent`: warning (amber) | destructive (red) | info (blue) | success (green)
 * - `size`: sm (16px) | md (20px, default)
 * - `message`: what is shown on hover or focus, and read out as its accessible name after the intent's word
 * - `open`: shows the message as if pointed at, for pictures
 *
 * The glyph is centred in the circle: an exclamation mark for warning and destructive, an "i" for info, a check for success.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { Check } from 'lucide-vue-next';
import { Tooltip } from '@/stock-components/patterns/Tooltip';
import type { ComponentEnvironment } from '@/stock-components/primitives/ComponentEnvironmentRoot';

export type StatusMarkIntent = 'warning' | 'destructive' | 'info' | 'success';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    intent: { type: String as PropType<StatusMarkIntent>, default: 'warning' },
    size: { type: String as PropType<'sm' | 'md'>, default: 'md' },
    message: { type: String, default: undefined },
    open: { type: Boolean, default: false },
});

const fill: Record<StatusMarkIntent, string> = {
    warning: 'bg-warning text-warning-foreground',
    destructive: 'bg-destructive text-destructive-foreground',
    info: 'bg-info text-info-foreground',
    success: 'bg-success text-success-foreground',
};
const word: Record<StatusMarkIntent, string> = { warning: 'Warning', destructive: 'Error', info: 'Note', success: 'Done' };
const name = computed(() => (props.message ? `${word[props.intent]}: ${props.message}` : word[props.intent]));
const box = computed(() => [
    'inline-grid shrink-0 place-items-center rounded-full font-bold leading-none',
    props.size === 'sm' ? 'size-4 text-[10px]' : 'size-5 text-[12px]',
    fill[props.intent],
]);
</script>

<template>
    <span class="inline-flex shrink-0">
        <Tooltip v-if="message" :componentEnvironment="componentEnvironment" :open="open || undefined" side="top" :content="message">
            <span v-bind="$attrs" tabindex="0" role="img" :aria-label="name" :class="[box, $attrs.class]">
                <Check v-if="intent === 'success'" :class="size === 'sm' ? 'size-2.5' : 'size-3'" stroke-width="3" aria-hidden="true" />
                <span v-else aria-hidden="true">{{ intent === 'info' ? 'i' : '!' }}</span>
            </span>
        </Tooltip>
        <span v-else v-bind="$attrs" role="img" :aria-label="name" :class="[box, $attrs.class]">
            <Check v-if="intent === 'success'" :class="size === 'sm' ? 'size-2.5' : 'size-3'" stroke-width="3" aria-hidden="true" />
            <span v-else aria-hidden="true">{{ intent === 'info' ? 'i' : '!' }}</span>
        </span>
    </span>
</template>
