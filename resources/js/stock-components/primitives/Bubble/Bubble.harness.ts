import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import type { Component } from 'vue';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from './index';
import type { BubbleAlign, BubbleReactionsAlign, BubbleReactionsSide, BubbleVariant } from './bubble.styles';

/**
 * Test harness for the Bubble primitive family — the component-test analogue
 * of a Pest page object. Tests query by role/text/data-slot, never by class
 * strings (a restyle must never turn this test red — see
 * component-testing.md).
 */
interface BubbleHarness extends RenderResult {
    bubble(): HTMLElement;
    content(): HTMLElement;
    text(): string;
    variant(): string | null;
    align(): string | null;
}

interface BubbleOptions {
    variant?: BubbleVariant;
    align?: BubbleAlign;
    class?: string;
    /** Render BubbleContent's `as` slot as a real anchor via as-child. */
    asChildLink?: boolean;
}

function bubbleApi(utils: RenderResult): BubbleHarness {
    // Scope to this render's container's own [data-slot=bubble] element so
    // multiple instances in one render (Group) don't cross-match.
    const bubble = () => utils.container.querySelector('[data-slot="bubble"]') as HTMLElement;
    const content = () => utils.container.querySelector('[data-slot="bubble-content"]') as HTMLElement;

    return {
        ...utils,
        bubble,
        content,
        text: () => content().textContent ?? '',
        variant: () => bubble().getAttribute('data-variant'),
        align: () => bubble().getAttribute('data-align'),
    };
}

/** Render a single Bubble > BubbleContent with the given slot text and props. */
export function renderBubble(slot: string, options: BubbleOptions = {}): BubbleHarness {
    const { variant, align, class: cls, asChildLink } = options;

    const contentChild = asChildLink ? h('a', { href: '#' }, slot) : slot;

    return bubbleApi(
        render(
            h(
                Bubble as Component,
                {
                    ...(variant !== undefined && { variant }),
                    ...(align !== undefined && { align }),
                    ...(cls !== undefined && { class: cls }),
                },
                {
                    default: () => h(BubbleContent as Component, asChildLink ? { asChild: true } : {}, { default: () => contentChild }),
                },
            ),
        ),
    );
}

interface BubbleGroupHarness extends RenderResult {
    group(): HTMLElement;
    bubbleCount(): number;
}

/** Render a BubbleGroup with N bubbles, one per message. */
export function renderBubbleGroup(messages: string[]): BubbleGroupHarness {
    const utils = render(
        h(
            BubbleGroup as Component,
            {},
            {
                default: () =>
                    messages.map(message =>
                        h(
                            Bubble as Component,
                            { key: message },
                            {
                                default: () => h(BubbleContent as Component, {}, { default: () => message }),
                            },
                        ),
                    ),
            },
        ),
    );

    return {
        ...utils,
        group: () => utils.container.querySelector('[data-slot="bubble-group"]') as HTMLElement,
        bubbleCount: () => utils.container.querySelectorAll('[data-slot="bubble"]').length,
    };
}

interface BubbleReactionsOptions {
    side?: BubbleReactionsSide;
    align?: BubbleReactionsAlign;
}

interface BubbleReactionsHarness extends RenderResult {
    reactions(): HTMLElement;
    side(): string | null;
    align(): string | null;
    chipLabels(): string[];
}

/** Render a Bubble with a BubbleReactions row holding static stand-in chips. */
export function renderBubbleReactions(chips: string[], options: BubbleReactionsOptions = {}): BubbleReactionsHarness {
    const { side, align } = options;

    const utils = render(
        h(
            Bubble as Component,
            { variant: 'secondary' },
            {
                default: () => [
                    h(BubbleContent as Component, {}, { default: () => 'Message' }),
                    h(
                        BubbleReactions as Component,
                        {
                            ...(side !== undefined && { side }),
                            ...(align !== undefined && { align }),
                        },
                        {
                            default: () => chips.map(chip => h('span', { key: chip }, chip)),
                        },
                    ),
                ],
            },
        ),
    );

    const reactions = () => utils.container.querySelector('[data-slot="bubble-reactions"]') as HTMLElement;

    return {
        ...utils,
        reactions,
        side: () => reactions().getAttribute('data-side'),
        align: () => reactions().getAttribute('data-align'),
        chipLabels: () => Array.from(reactions().querySelectorAll('span')).map(el => el.textContent ?? ''),
    };
}
