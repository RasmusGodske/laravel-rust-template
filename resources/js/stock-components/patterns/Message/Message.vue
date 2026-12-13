<script lang="ts" setup>
/**
 * Canonical Message pattern — lays out ONE message: avatar, header, the
 * bubble surface, and footer, with start/end alignment. A faithful port of
 * shadcn-vue's `Message`. Composes existing primitives (`Avatar`, `Bubble`,
 * `Marker`, `Button`), so it's a design-system PATTERN, not a primitive. It
 * still speaks in *looks* (`align`) — the semantic role layer is the future
 * `ChatMessage`, which wraps this.
 *
 * Pure composition, no named slots: callers place `MessageAvatar` and
 * `MessageContent` (which itself wraps `MessageHeader` / `Bubble` /
 * `MessageFooter`) as direct children. Omitting `MessageHeader` /
 * `MessageFooter` from the markup is how "no header" / "no footer" is
 * expressed — there is no conditional-slot-detection logic here, matching
 * upstream and the sibling Bubble/Marker family's "presentational container
 * only" style.
 *
 * `align="end"` is the SINGLE SOURCE of alignment truth for the whole
 * composition — it flips avatar/content order (`data-[align=end]:flex-row-reverse`)
 * and every downstream sub-component (MessageContent, MessageFooter, and a
 * composed Bubble) reacts to this same `data-align` flag via its own
 * `group-data-[align=end]/message:` selector. See `message.styles.ts`'s
 * header comment for the full mechanism — don't re-derive it here.
 *
 * Wraps the vendored `ui/message` base (reka-ui `Primitive`, `as`/`as-child`
 * polymorphism, `data-slot`/`data-align` attributes).
 *
 * @see resources/design-system/DESIGN.md
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Message as UiMessage } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageBase, type MessageAlign } from './message.styles';

/** @public */
export type { MessageAlign } from './message.styles';

interface Props extends PrimitiveProps {
    align?: MessageAlign;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    align: 'start',
    as: 'div',
});

// The message as laid out: the line above it, what it says, the line under it.
</script>

<template>
    <UiMessage :as="as" :asChild="asChild" :align="align" :class="cn(messageBase, props.class)">
        <slot />
    </UiMessage>
</template>
