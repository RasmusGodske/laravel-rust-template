<script setup lang="ts">
/**
 * Canonical ChatComposer — the message-authoring bar pinned at the bottom of
 * a chat surface. Pure: it holds draft text and emits
 * `@send`/`@stop`; it never touches transport, persistence, or who-am-I.
 *
 * our own pattern (no shadcn base) built on the existing `Textarea`
 * (already auto-grows via `field-sizing-content`, no JS) + `Button` (send/
 * stop) primitives.
 *
 * Enter sends; Shift+Enter inserts a newline — we only `preventDefault()`
 * for the Enter-alone case, so Shift+Enter falls through to the browser's
 * own native newline insertion. Sending is blocked when the draft is empty/
 * whitespace, or `disabled`/`sending`.
 *
 * `:stoppable` + `sending` swaps the send button for a stop button (AI
 * streaming) — clicking it emits `@stop` instead of attempting a send.
 * `#actions` ships EMPTY — the attachments extension point;
 * the object-shaped `@send` payload (`{ text }`) is forward-stable for a
 * later `{ text, attachments }` with zero refactor.
 *
 */
import { computed, useId } from 'vue';
import type { HTMLAttributes } from 'vue';
import { Send, Square } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { Textarea } from '@/stock-components/primitives/Textarea';
import { Button } from '@/stock-components/primitives/Button';
import { Spinner } from '@/stock-components/primitives/Spinner';
import { chatComposerSurfaceBase, chatComposerTextareaBase } from './chat-composer.styles';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/** @public — the `@send` payload shape (nested-data rule, forward-stable for `{ text, attachments }`); downstream sprint tasks (ChatWindow) type against this. */
export interface ChatComposerSendPayload {
    text: string;
}

interface Props {
    placeholder?: string;
    disabled?: boolean;
    /** Busy/in-flight state: shows a spinner in the send button (or, with `stoppable`, swaps it for a stop button). */
    sending?: boolean;
    maxLength?: number;
    /** AI-streaming mode: while `sending`, the send button becomes a stop button that emits `@stop`. */
    stoppable?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    placeholder: 'Write a message…',
    disabled: false,
    sending: false,
    maxLength: undefined,
    stoppable: false,
    class: undefined,
});

const draft = defineModel<string>();

const emit = defineEmits<{
    send: [payload: ChatComposerSendPayload];
    stop: [];
}>();

const textareaId = useId();

const isStopMode = computed(() => props.stoppable && props.sending);

const canSend = computed(() => {
    if (props.disabled || props.sending) return false;
    return (draft.value ?? '').trim().length > 0;
});

const sendButtonDisabled = computed(() => (isStopMode.value ? props.disabled : !canSend.value));

/** Sends what is written, and empties the box; answers with what the page's send returned. */
function trySend(): void {
    if (props.disabled || props.sending) return;

    const text = (draft.value ?? '').trim();
    if (!text) return;

    emit('send', { text });
    draft.value = '';
}

function handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    trySend();
}

function handleButtonClick(): void {
    if (isStopMode.value) emit('stop');
    else trySend();
}

const t = useInjectedTranslate();
</script>

<template>
    <div data-slot="chat-composer" :class="cn(chatComposerSurfaceBase, props.class)">
        <label :for="textareaId" class="sr-only">{{ t('stock-chat-composer-message') }}</label>
        <Textarea
            :id="textareaId"
            v-model="draft"
            :placeholder="placeholder"
            :disabled="disabled"
            :maxlength="maxLength"
            rows="1"
            :class="chatComposerTextareaBase"
            @keydown="handleKeydown"
        />
        <div class="flex items-center gap-1">
            <slot name="actions" />
            <Button
                type="button"
                size="icon"
                :aria-label="isStopMode ? t('stock-chat-composer-stop') : t('stock-chat-composer-send-message')"
                :disabled="sendButtonDisabled"
                @click="handleButtonClick"
            >
                <Spinner v-if="sending && !isStopMode" size="sm" aria-hidden="true" />
                <Square v-else-if="isStopMode" aria-hidden="true" />
                <Send v-else aria-hidden="true" />
            </Button>
        </div>
    </div>
</template>
