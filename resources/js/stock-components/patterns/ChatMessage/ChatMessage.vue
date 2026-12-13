<script lang="ts" setup>
/**
 * Canonical ChatMessage — the component developers reach for day-to-day. It
 * speaks in ROLES, not looks: `sender` renders the mapped `Message` +
 * `Bubble` variant + alignment, or a `Marker` separator for `sender="system"`
 * (no bubble). This is the single chokepoint the role→look mapping lives in
 * — see the table below and `chat-message.md`.
 *
 * "Which message is mine?" (`userId === currentUserId`) is app knowledge and
 * never lives here — the caller resolves `sender` before calling in.
 *
 * Reactions render through `ReactionChip` (co-located sub-component, owned
 * here, since how a reaction is drawn belongs to the message) into `Bubble`'s `BubbleReactions` slot; a chip's
 * `@react` bubbles up unchanged as ChatMessage's own `@react`. `#actions` is
 * a hover-reveal extension point (the future reaction-picker seam, Decision
 * #5) that ships empty — the feature fills it.
 *
 */
import { computed, useSlots } from 'vue';
import type { HTMLAttributes } from 'vue';
import { Avatar } from '@/stock-components/primitives/Avatar';
import { Bubble, BubbleContent, BubbleReactions } from '@/stock-components/primitives/Bubble';
import type { BubbleVariant } from '@/stock-components/primitives/Bubble';
import { Marker, MarkerContent } from '@/stock-components/primitives/Marker';
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageHeader } from '@/stock-components/patterns/Message';
import type { MessageAlign } from '@/stock-components/patterns/Message';
import ReactionChip from './ReactionChip.vue';
import { chatMessageActionsBase } from './chat-message.styles';

/** @public — the role vocabulary; downstream sprint tasks (ChatWindow, connected pages) type against this. */
export type ChatMessageSender = 'me' | 'them' | 'ai' | 'system';
/** @public — the delivery-status vocabulary; downstream sprint tasks type against this. */
export type ChatMessageStatus = 'sending' | 'sent' | 'failed';

/** @public — one reaction entry (nested-data rule — never parallel arrays); downstream sprint tasks type against this. */
export interface ChatMessageReaction {
    emoji: string;
    count: number;
    reactedByMe: boolean;
}

interface Props {
    sender: ChatMessageSender;
    senderName?: string;
    timestamp?: string;
    /** Image URL, forwarded to Avatar's `src` — Avatar itself derives initials from `senderName` as the fallback. */
    avatar?: string;
    showAvatar?: boolean;
    /** Tightens a run of consecutive messages from one sender: suppresses the header and makes the avatar `invisible` (space-preserving) — the component-owned version of MessageGroup's composition convention. */
    grouped?: boolean;
    status?: ChatMessageStatus;
    reactions?: ChatMessageReaction[];
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    senderName: undefined,
    timestamp: undefined,
    avatar: undefined,
    showAvatar: true,
    grouped: false,
    status: undefined,
    reactions: () => [],
});

const emit = defineEmits<{
    react: [payload: { emoji: string }];
}>();

const slots = useSlots();

// The message as a person reads it: who sent it, when, and what it says (a system line has no sender).

/** The ONE role→look chokepoint — see chat-message.md's table. `system` never reaches this map (rendered as a Marker instead). */
const ROLE_LOOK: Record<Exclude<ChatMessageSender, 'system'>, { variant: BubbleVariant; align: MessageAlign }> = {
    me: { variant: 'default', align: 'end' },
    them: { variant: 'secondary', align: 'start' },
    ai: { variant: 'tinted', align: 'start' },
};

// Only read in the template's non-system branch, where `sender` is guaranteed
// to be one of the three mapped roles.
const bubbleVariant = computed(() => ROLE_LOOK[props.sender as Exclude<ChatMessageSender, 'system'>].variant);
const messageAlign = computed(() => ROLE_LOOK[props.sender as Exclude<ChatMessageSender, 'system'>].align);

const headerText = computed(() => [props.senderName, props.timestamp].filter(Boolean).join(' · '));
const showHeader = computed(() => !props.grouped && (Boolean(headerText.value) || Boolean(slots.header)));

const statusLabel = computed(() => {
    if (props.status === 'sending') return 'Sending…';
    if (props.status === 'sent') return 'Sent';
    if (props.status === 'failed') return 'Failed to send';
    return null;
});
const showFooter = computed(() => Boolean(slots.footer) || Boolean(statusLabel.value));

function handleReact(payload: { emoji: string }): void {
    emit('react', payload);
}
</script>

<template>
    <Marker v-if="sender === 'system'" variant="separator" :class="props.class">
        <MarkerContent><slot /></MarkerContent>
    </Marker>

    <Message v-else :align="messageAlign" :class="props.class">
        <MessageAvatar v-if="showAvatar" :class="grouped ? 'invisible' : ''">
            <Avatar :src="avatar" :name="senderName" />
        </MessageAvatar>
        <MessageContent>
            <MessageHeader v-if="showHeader">
                <slot name="header">{{ headerText }}</slot>
            </MessageHeader>

            <div class="flex items-center gap-1" :class="messageAlign === 'end' ? 'flex-row-reverse' : ''">
                <Bubble :variant="bubbleVariant" :align="messageAlign">
                    <BubbleContent><slot /></BubbleContent>
                    <BubbleReactions v-if="reactions.length">
                        <ReactionChip
                            v-for="reaction in reactions"
                            :key="reaction.emoji"
                            :emoji="reaction.emoji"
                            :count="reaction.count"
                            :reactedByMe="reaction.reactedByMe"
                            @react="handleReact"
                        />
                    </BubbleReactions>
                </Bubble>
                <div role="presentation" :class="chatMessageActionsBase">
                    <slot name="actions" />
                </div>
            </div>

            <MessageFooter v-if="showFooter">
                <slot name="footer">
                    <Marker v-if="statusLabel">
                        <MarkerContent>{{ statusLabel }}</MarkerContent>
                    </Marker>
                </slot>
            </MessageFooter>
        </MessageContent>
    </Message>
</template>
