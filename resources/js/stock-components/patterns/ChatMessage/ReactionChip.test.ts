import { fireEvent } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import type { EmojiVisual, ReactionEmojiResolver } from '@/stock-components/lib/reactions';
import { renderReactionChip } from './ReactionChip.harness';

/**
 * Static stand-in glyph for the 'visual' resolver branch — a plain SVG, no
 * animation (fixture glyphs must be genuinely static; the CSS `animations:"disabled"` freeze does not
 * cover JS-driven/animated-image glyphs).
 */
const FixtureStarGlyph = {
    name: 'FixtureStarGlyph',
    render: () => h('svg', { 'data-testid': 'fixture-star-glyph', viewBox: '0 0 24 24' }),
};

const FIXTURE_CUSTOM_KEY = 'custom:party-star';
const FIXTURE_CUSTOM_LABEL = 'Party Star';

const fixtureResolver: ReactionEmojiResolver = {
    resolve: (key): EmojiVisual =>
        key === FIXTURE_CUSTOM_KEY
            ? { kind: 'visual', component: FixtureStarGlyph, label: FIXTURE_CUSTOM_LABEL }
            : { kind: 'text', value: key, label: key },
};

describe('ReactionChip', () => {
    it('renders the count', () => {
        const chip = renderReactionChip({ count: 5 });
        expect(chip.button().textContent).toContain('5');
    });

    it('renders the default resolver as text with role=img and aria-label from the key (no provider)', () => {
        const chip = renderReactionChip({ emoji: '👍' });
        expect(chip.glyph().textContent).toBe('👍');
        expect(chip.glyph().getAttribute('aria-label')).toBe('👍');
    });

    it('renders a visual custom emoji key via a fixture resolver as the fixture glyph component, with its aria-label', () => {
        const chip = renderReactionChip({ emoji: FIXTURE_CUSTOM_KEY, resolver: fixtureResolver });

        expect(chip.container.querySelector('[data-testid="fixture-star-glyph"]')).toBeTruthy();
        expect(chip.glyph().getAttribute('aria-label')).toBe(FIXTURE_CUSTOM_LABEL);
    });

    it('emits react with the emoji key when clicked', async () => {
        const chip = renderReactionChip({ emoji: '🎉' });

        await fireEvent.click(chip.button());

        expect(chip.emitted().react).toEqual([[{ emoji: '🎉' }]]);
    });

    it('reflects reactedByMe as a distinct pressed state', () => {
        const reacted = renderReactionChip({ reactedByMe: true });
        expect(reacted.button().getAttribute('aria-pressed')).toBe('true');

        const notReacted = renderReactionChip({ reactedByMe: false });
        expect(notReacted.button().getAttribute('aria-pressed')).toBe('false');
    });
});
