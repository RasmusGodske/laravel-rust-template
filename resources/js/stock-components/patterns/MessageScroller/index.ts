export { default as MessageScroller } from './MessageScroller.vue';
export { default as MessageScrollerButton } from './MessageScrollerButton.vue';
export { default as MessageScrollerContent } from './MessageScrollerContent.vue';
export { default as MessageScrollerItem } from './MessageScrollerItem.vue';
export { default as MessageScrollerProvider } from './MessageScrollerProvider.vue';
export { default as MessageScrollerViewport } from './MessageScrollerViewport.vue';

/** @public — consumed by downstream sprint tasks (ChatWindow) once built */
export type {
    MessageScrollerButtonDirection,
    MessageScrollerDefaultScrollPosition,
    MessageScrollerProviderProps,
    MessageScrollerScrollable,
    MessageScrollerScrollAlign,
    MessageScrollerScrollOptions,
    MessageScrollerVisibilityState,
} from './message-scroller.types';

// Pattern-internal composables (see each file's header comment). ChatWindow consumes these to wire
// auto-scroll-on-new-message and the jump button.
export { useMessageScroller } from './useMessageScroller';
export { useMessageScrollerScrollable } from './useMessageScrollerScrollable';
/** @public — exported API surface for a future consumer (read receipts); unconsumed within this task. */
export { useMessageScrollerVisibility } from './useMessageScrollerVisibility';
