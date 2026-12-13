<script lang="ts" setup>
/**
 * Canonical MessageScrollerProvider — owns the scroll state machine via
 * provide/inject (pin-to-live-edge, prepend preservation, turn anchoring,
 * jump control). A faithful port of shadcn-vue's `MessageScrollerProvider`.
 * Pure delegation: all behavior lives in the vendored, pristine
 * `ui/message-scroller` composable engine (zero reka-ui imports) — this component and its siblings exist only to
 * give the family a design-system home and (for `MessageScrollerButton`)
 * swap in our canonical `Button`.
 *
 * @see resources/design-system/DESIGN.md
 */
import { MessageScrollerProvider as UiMessageScrollerProvider } from '@/stock-components/ui/message-scroller';
import type { MessageScrollerProviderProps } from './message-scroller.types';

defineProps<MessageScrollerProviderProps>();
</script>

<template>
    <UiMessageScrollerProvider
        :autoScroll="autoScroll"
        :defaultScrollPosition="defaultScrollPosition"
        :scrollEdgeThreshold="scrollEdgeThreshold"
        :scrollPreviousItemPeek="scrollPreviousItemPeek"
        :scrollMargin="scrollMargin"
    >
        <slot />
    </UiMessageScrollerProvider>
</template>
