<script setup lang="ts">
/**
 * Canonical Callout primitive — a small note inside content that explains a
 * consequence or confirms a result, placed next to what it is about (under a
 * field, at the top of a side panel, inside a dialog).
 *
 * Banner is the full-width page strip, Toast is transient; Callout lives inside
 * the content it annotates. Every intent shares one grey surface — only the
 * icon carries the intent colour — and there is no close button.
 *
 * Props:
 *   - `intent` — neutral | info | success | warning | destructive (default: info)
 *   - `title`  — optional bold first sentence, rendered in the same run of text
 *                as the body (not a heading line)
 *   - `icon`   — show the intent icon (default: true)
 *   - `live`   — off | polite | assertive (default: off). polite renders
 *                role="status", assertive role="alert"; use them when the
 *                callout appears in response to something the user did.
 *   - `class`  — extra classes, merged onto the root element
 *
 * Slots:
 *   - default  — the body; inline links are supported
 *   - #action  — one trailing action (an inline link or an inline Button),
 *                rendered at the end of the text
 *
 * Class strings live in the framework-neutral `callout.styles.ts`
 * .
 */
import { computed } from 'vue';
import type { Component, HTMLAttributes, PropType } from 'vue';
import { CircleCheck, CircleDot, Info, OctagonAlert, TriangleAlert } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import {
    calloutAction,
    calloutBase,
    calloutIconBase,
    calloutIconIntentClasses,
    calloutText,
    calloutTitle,
    type CalloutIntent,
    type CalloutLive,
} from './callout.styles';

export type { CalloutIntent, CalloutLive } from './callout.styles';

const props = defineProps({
    intent: {
        type: String as PropType<CalloutIntent>,
        default: 'info',
    },
    title: {
        type: String,
        default: undefined,
    },
    icon: {
        type: Boolean,
        default: true,
    },
    live: {
        type: String as PropType<CalloutLive>,
        default: 'off',
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const intentIcons: Record<CalloutIntent, Component> = {
    neutral: CircleDot,
    info: Info,
    success: CircleCheck,
    warning: TriangleAlert,
    destructive: OctagonAlert,
};

const liveRoles: Record<CalloutLive, string | undefined> = {
    off: undefined,
    polite: 'status',
    assertive: 'alert',
};

const role = computed(() => liveRoles[props.live]);
</script>

<template>
    <div :role="role" :class="cn(calloutBase, props.class)">
        <component
            :is="intentIcons[intent]"
            v-if="icon"
            :class="cn(calloutIconBase, calloutIconIntentClasses[intent])"
            :stroke-width="1.5"
            aria-hidden="true"
        />
        <div :class="calloutText">
            <template v-if="title">
                <strong :class="calloutTitle">{{ title }}</strong>{{ ' ' }}
            </template>
            <slot />
            <template v-if="$slots.action">
                {{ ' ' }}<span :class="calloutAction"><slot name="action" /></span>
            </template>
        </div>
    </div>
</template>
