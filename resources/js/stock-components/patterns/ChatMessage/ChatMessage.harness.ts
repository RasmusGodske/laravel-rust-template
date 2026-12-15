import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { ChatMessage } from './index';
import type { ChatMessageReaction, ChatMessageSender, ChatMessageStatus } from './index';

/**
 * Test harness for `ChatMessage` — the component-test analogue of a Pest
 * page object. Tests query by `data-slot` (the same attribute Bubble/Marker/
 * Message already expose — see their own harnesses) and by role, never by
 * class strings.
 */
interface ChatMessageHarness extends RenderResult {
    message(): HTMLElement | null;
    bubble(): HTMLElement | null;
    marker(): HTMLElement | null;
    bubbleVariant(): string | null;
    messageAlign(): string | null;
    /** Finds a rendered ReactionChip by its (rendered) emoji key — matched by leading text, not accessible-name computation. */
    reactionChip(emoji: string): HTMLElement;
}

interface ChatMessageOptions {
    sender: ChatMessageSender;
    senderName?: string;
    timestamp?: string;
    reactions?: ChatMessageReaction[];
    status?: ChatMessageStatus;
    content?: string;
}

function chatMessageApi(utils: RenderResult): ChatMessageHarness {
    const scope = () => utils.container as HTMLElement;
    const bubble = () => scope().querySelector('[data-slot="bubble"]') as HTMLElement | null;
    const message = () => scope().querySelector('[data-slot="message"]') as HTMLElement | null;
    const marker = () => scope().querySelector('[data-slot="marker"]') as HTMLElement | null;

    return {
        ...utils,
        message,
        bubble,
        marker,
        bubbleVariant: () => bubble()?.getAttribute('data-variant') ?? null,
        messageAlign: () => message()?.getAttribute('data-align') ?? null,
        reactionChip: (emoji: string) => {
            const match = within(scope())
                .getAllByRole('button')
                .find(button => button.textContent?.startsWith(emoji));
            if (!match) {
                throw new Error(`No reaction chip found for "${emoji}"`);
            }
            return match;
        },
    };
}

/** Render ChatMessage for a given sender, with a default-slot body. */
export function renderChatMessage(options: ChatMessageOptions): ChatMessageHarness {
    const { sender, senderName, timestamp, reactions, status, content = 'Hello' } = options;

    return chatMessageApi(
        render(ChatMessage, {
            props: {
                sender,
                ...(senderName !== undefined && { senderName }),
                ...(timestamp !== undefined && { timestamp }),
                ...(reactions !== undefined && { reactions }),
                ...(status !== undefined && { status }),
            },
            slots: { default: () => content },
        }),
    );
}
