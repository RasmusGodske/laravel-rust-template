import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { ReactionEmojisKey } from '@/stock-components/lib/reactions';
import type { ReactionEmojiResolver } from '@/stock-components/lib/reactions';
import { ReactionChip } from './index';

/**
 * Test harness for `ReactionChip` — the component-test analogue of a Pest
 * page object. Tests query by role and accessible text, never by class
 * strings (a restyle must never turn this test red — see
 * component-testing.md).
 */
interface ReactionChipHarness extends RenderResult {
    button(): HTMLButtonElement;
    glyph(): HTMLElement;
}

interface ReactionChipOptions {
    emoji?: string;
    count?: number;
    reactedByMe?: boolean;
    /** Injects a resolver via `useReactionEmojis`'s provide/inject contract — omit to exercise the default resolver. */
    resolver?: ReactionEmojiResolver;
}

function reactionChipApi(utils: RenderResult): ReactionChipHarness {
    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        button: () => scope().getByRole('button') as HTMLButtonElement,
        glyph: () => scope().getByRole('img'),
    };
}

/** Render a single ReactionChip, optionally with an injected fixture resolver. */
export function renderReactionChip(options: ReactionChipOptions = {}): ReactionChipHarness {
    const { emoji = '👍', count = 1, reactedByMe = false, resolver } = options;

    return reactionChipApi(
        render(ReactionChip, {
            props: { emoji, count, reactedByMe },
            global: {
                provide: {
                    ...(resolver && { [ReactionEmojisKey as symbol]: resolver }),
                },
            },
        }),
    );
}
