<script lang="ts" setup>
/**
 * Canonical ChatWindow — the whole chat frame: a scrolling message list with
 * a pinned, swappable composer footer. our own pattern,
 * ties the kit together by composing `MessageScrollerProvider`/`MessageScroller`
 * (the list + scroll behavior), `ChatMessage` (default per-row rendering),
 * and `ChatComposer` (the default footer).
 *
 * Pure: messages arrive as props, actions leave as emits. The connected
 * wrapper (Inertia data, who-am-I, sending, AI streaming) is out of scope —
 * it wraps this later.
 *
 * Layered API: `:messages` alone renders a working auto-scrolling list with
 * a default `ChatComposer` footer. `:hasMore`/`:loadingOlder` drive the
 * load-older-history affordance; `:composer="false"` (or a `#composer`
 * override) reshapes or removes the footer; `#message`/`#header`/`#empty`
 * override the rest.
 *
 * Auto-scroll wiring: `MessageScrollerProvider` is mounted with `autoScroll`
 * + `defaultScrollPosition="end"` — a new message pins to the live edge
 * unless the reader scrolled up (the engine's own jump button then shows,
 * owned entirely by `MessageScroller`/`MessageScrollerButton`). No coupling
 * to the composer — new messages scroll regardless of who sent them.
 *
 * Load-more wiring: `ChatWindowLoadMoreWatcher` below is a tiny renderless
 * component mounted INSIDE the Provider's slot (the harness `Capture`
 * pattern from MessageScroller.harness.ts) — `useMessageScrollerScrollable()`
 * only resolves via inject for descendants of the Provider, and ChatWindow's
 * own `<script setup>` is the Provider's PARENT, not a descendant. It watches
 * `scrollable.start` (MessageScroller's "can still scroll toward start" flag)
 * for a true -> false transition — the reader reaching the top edge — and
 * emits `loadMore`, gated on `hasMore`/`!loadingOlder`. Transition-based (not
 * level-based) so it fires once per genuine "hit the top" and doesn't refire
 * while parked there; after older history is prepended the preserved scroll
 * position moves the reader back off the exact top, so scrolling up again
 * re-arms it.
 *
 */
import { defineComponent, watch } from 'vue';
import type { HTMLAttributes } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { Spinner } from '@/stock-components/primitives/Spinner';
import {
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    MessageScrollerViewport,
    useMessageScrollerScrollable,
} from '@/stock-components/patterns/MessageScroller';
import { ChatMessage } from '@/stock-components/patterns/ChatMessage';
import type { ChatMessageReaction, ChatMessageSender, ChatMessageStatus } from '@/stock-components/patterns/ChatMessage';
import { ChatComposer } from '@/stock-components/patterns/ChatComposer';
import type { ChatComposerSendPayload } from '@/stock-components/patterns/ChatComposer';
import {
    chatWindowComposerBase,
    chatWindowEmptyBase,
    chatWindowHeaderBase,
    chatWindowLoadingOlderBase,
    chatWindowRootBase,
    chatWindowScrollerBase,
} from './chat-window.styles';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/**
 * @public — the package's OWN `messages` item shape (no generated app types: a stock
 * component defines its own). Typed against `ChatMessage`'s actual props; a
 * connected chat page types against this.
 */
export interface ChatMessageData {
    id: string;
    sender: ChatMessageSender;
    senderName?: string;
    timestamp?: string;
    text: string;
    avatar?: string;
    reactions?: ChatMessageReaction[];
    status?: ChatMessageStatus;
}

interface Props {
    messages: ChatMessageData[];
    /** More history is available above — drives `@loadMore` when the reader hits the top. */
    hasMore?: boolean;
    /** Busy/in-flight state for a `@loadMore` fetch — shows a top-anchored spinner, gates re-triggering. */
    loadingOlder?: boolean;
    emptyText?: string;
    /** `false` renders NO footer (read-only transcript) and ignores `#composer`. Default `true`. */
    composer?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    hasMore: false,
    loadingOlder: false,
    emptyText: 'No messages yet',
    composer: true,
    class: undefined,
});

const emit = defineEmits<{
    send: [payload: ChatComposerSendPayload];
    loadMore: [];
    react: [payload: { messageId: string; emoji: string }];
}>();

function handleSend(payload: ChatComposerSendPayload): void {
    emit('send', payload);
}

function handleReact(messageId: string, payload: { emoji: string }): void {
    emit('react', { messageId, emoji: payload.emoji });
}

function handleLoadMore(): void {
    if (!props.hasMore || props.loadingOlder) return;
    emit('loadMore');
}

/** See this file's header comment for why this exists and why it must live here. */
const ChatWindowLoadMoreWatcher = defineComponent({
    name: 'ChatWindowLoadMoreWatcher',
    setup() {
        const scrollable = useMessageScrollerScrollable();
        watch(
            () => scrollable.value.start,
            (start, previousStart) => {
                if (previousStart === true && start === false) handleLoadMore();
            },
        );
        return () => null;
    },
});

const t = useInjectedTranslate();
</script>

<template>
    <div data-slot="chat-window" :class="cn(chatWindowRootBase, props.class)">
        <div v-if="$slots.header" data-slot="chat-window-header" :class="chatWindowHeaderBase">
            <slot name="header" />
        </div>

        <div v-if="messages.length === 0" data-slot="chat-window-empty" :class="chatWindowEmptyBase">
            <slot name="empty">{{ emptyText }}</slot>
        </div>

        <MessageScrollerProvider v-else autoScroll defaultScrollPosition="end">
            <ChatWindowLoadMoreWatcher />
            <MessageScroller :class="chatWindowScrollerBase">
                <div v-if="loadingOlder" role="status" data-slot="chat-window-loading-older" :class="chatWindowLoadingOlderBase">
                    <Spinner size="sm" aria-hidden="true" />
                    <span>{{ t('stock-chat-window-loading-earlier-messages') }}</span>
                </div>
                <MessageScrollerViewport>
                    <MessageScrollerContent>
                        <MessageScrollerItem v-for="message in messages" :key="message.id" :messageId="message.id">
                            <slot name="message" :message="message">
                                <ChatMessage
                                    :sender="message.sender"
                                    :senderName="message.senderName"
                                    :timestamp="message.timestamp"
                                    :avatar="message.avatar"
                                    :reactions="message.reactions"
                                    :status="message.status"
                                    @react="payload => handleReact(message.id, payload)"
                                >
                                    {{ message.text }}
                                </ChatMessage>
                            </slot>
                        </MessageScrollerItem>
                    </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton direction="end" />
            </MessageScroller>
        </MessageScrollerProvider>

        <div v-if="composer" data-slot="chat-window-composer" :class="chatWindowComposerBase">
            <slot name="composer">
                <ChatComposer @send="handleSend" />
            </slot>
        </div>
    </div>
</template>
