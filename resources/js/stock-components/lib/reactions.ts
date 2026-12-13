import { inject } from 'vue';
import type { Component, InjectionKey } from 'vue';

/**
 * The reaction-emoji resolver design-system components inject to turn an
 * opaque reaction KEY into something renderable. A reaction carries only a key, so
 * the components never know which emoji set or custom images the host has.
 *
 * A reaction never carries a glyph, only a key ('unicode:👍', 'custom:party-star',
 * …, opaque to the design system) — so custom icon sets and animated emojis
 * can be added later without touching the data model or this contract.
 *
 * Mirrors `useDesignSystemLink` (`./link.ts`): a provided dependency, not an
 * app import, so the module stays pure and portable. The host provides its
 * real resolver ONCE at the root; tests and guide examples inject their own
 * fixture. When nothing is provided, the default resolver
 * below renders every key as its own literal text — the correct degradation
 * for an opaque key the design system has no app-level meaning to resolve.
 */
export const ReactionEmojisKey: InjectionKey<ReactionEmojiResolver> = Symbol('reaction-emojis');

/** A unicode (or otherwise plain-text) glyph — the design system renders a `<span>`. */
export interface EmojiVisualText {
    kind: 'text';
    value: string;
    label: string;
}

/**
 * A custom glyph — an icon-library component, a company icon, or an animated
 * gif/Lottie. The design system renders the COMPONENT (never a `src`), which
 * is what unlocks custom icon sets and animation. Guardrail (reactions.md):
 * this must be a pure, sizeable, non-interactive leaf glyph — never a
 * component that renders the whole chip its own way.
 */
export interface EmojiVisualComponent {
    kind: 'visual';
    component: Component;
    label: string;
}

/** @public — the resolved-glyph contract; downstream sprint tasks (ChatWindow, connected pages) provide real resolvers against this shape. */
export type EmojiVisual = EmojiVisualText | EmojiVisualComponent;

/** @public — the injected-resolver contract; downstream sprint tasks provide the real (app-level) resolver against this shape. */
export interface ReactionEmojiResolver {
    resolve(key: string): EmojiVisual;
}

/** Every key renders as its own literal text — the correct degradation with no app-provided resolver. */
const defaultReactionEmojiResolver: ReactionEmojiResolver = {
    resolve: key => ({ kind: 'text', value: key, label: key }),
};

/** The host- or test-provided reaction resolver, or the literal-text default when none is provided. */
export function useReactionEmojis(): ReactionEmojiResolver {
    return inject(ReactionEmojisKey, defaultReactionEmojiResolver);
}
