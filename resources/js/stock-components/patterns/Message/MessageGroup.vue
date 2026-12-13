<script lang="ts" setup>
/**
 * Canonical MessageGroup — groups consecutive `Message`s from one sender
 * with tighter spacing (`gap-2`) than a caller's own multi-message stack.
 *
 * "Avatar shows once" (the design doc's grouping behavior) is a COMPOSITION
 * convention, not logic owned by this component: the caller includes
 * `MessageAvatar` on only one of the grouped messages (typically the last,
 * so it sits beside the final bubble in the run) and omits it on the rest —
 * exactly mirroring how `MessageHeader`/`MessageFooter` omission works.
 * There is no sibling-aware "hide all but the first avatar" mechanism here,
 * faithfully matching the vendored upstream base, which has none either.
 * See the `Grouped` story for the composition in practice.
 *
 * Wraps the vendored `ui/message` base. No semantic-token reskin needed.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { MessageGroup as UiMessageGroup } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageGroupBase } from './message.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiMessageGroup :as="as" :asChild="asChild" :class="cn(messageGroupBase, props.class)">
        <slot />
    </UiMessageGroup>
</template>
