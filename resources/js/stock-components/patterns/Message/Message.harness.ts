import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import type { Component } from 'vue';
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from './index';
import type { MessageAlign } from './message.styles';

/**
 * Test harness for the Message pattern family — the component-test analogue
 * of a Pest page object. Tests query by role/text/data-slot, never by class
 * strings (a restyle must never turn this test red — see
 * component-testing.md).
 *
 * The bubble surface itself is a plain stand-in node (Bubble has its own
 * test suite in Primitives/Bubble) — this harness tests only what Message
 * owns: align, and header/footer/avatar presence-by-composition.
 */
interface MessageHarness extends RenderResult {
    message(): HTMLElement;
    content(): HTMLElement;
    avatar(): HTMLElement | null;
    header(): HTMLElement | null;
    footer(): HTMLElement | null;
    align(): string | null;
}

interface MessageOptions {
    align?: MessageAlign;
    class?: string;
    withAvatar?: boolean;
    headerText?: string;
    footerText?: string;
}

function messageApi(utils: RenderResult): MessageHarness {
    // Scope to this render's container's own [data-slot=message] element so
    // multiple instances in one render (Group) don't cross-match.
    const message = () => utils.container.querySelector('[data-slot="message"]') as HTMLElement;
    const content = () => utils.container.querySelector('[data-slot="message-content"]') as HTMLElement;
    const avatar = () => utils.container.querySelector('[data-slot="message-avatar"]') as HTMLElement | null;
    const header = () => utils.container.querySelector('[data-slot="message-header"]') as HTMLElement | null;
    const footer = () => utils.container.querySelector('[data-slot="message-footer"]') as HTMLElement | null;

    return {
        ...utils,
        message,
        content,
        avatar,
        header,
        footer,
        align: () => message().getAttribute('data-align'),
    };
}

/** Render a single Message with optional avatar/header/footer and a stand-in bubble slot. */
export function renderMessage(bubbleText: string, options: MessageOptions = {}): MessageHarness {
    const { align, class: cls, withAvatar, headerText, footerText } = options;

    return messageApi(
        render(
            h(
                Message as Component,
                {
                    ...(align !== undefined && { align }),
                    ...(cls !== undefined && { class: cls }),
                },
                {
                    default: () => [
                        ...(withAvatar ? [h(MessageAvatar as Component, {}, { default: () => 'AV' })] : []),
                        h(
                            MessageContent as Component,
                            {},
                            {
                                default: () => [
                                    ...(headerText !== undefined ? [h(MessageHeader as Component, {}, { default: () => headerText })] : []),
                                    bubbleText,
                                    ...(footerText !== undefined ? [h(MessageFooter as Component, {}, { default: () => footerText })] : []),
                                ],
                            },
                        ),
                    ],
                },
            ),
        ),
    );
}

interface MessageGroupHarness extends RenderResult {
    group(): HTMLElement;
    messageCount(): number;
}

/** Render a MessageGroup with N messages, one per string. */
export function renderMessageGroup(messages: string[]): MessageGroupHarness {
    const utils = render(
        h(
            MessageGroup as Component,
            {},
            {
                default: () =>
                    messages.map(text =>
                        h(
                            Message as Component,
                            { key: text },
                            {
                                default: () => h(MessageContent as Component, {}, { default: () => text }),
                            },
                        ),
                    ),
            },
        ),
    );

    return {
        ...utils,
        group: () => utils.container.querySelector('[data-slot="message-group"]') as HTMLElement,
        messageCount: () => utils.container.querySelectorAll('[data-slot="message"]').length,
    };
}
