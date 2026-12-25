import { render, screen } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { SmallListCard } from './index';

describe('SmallListCard', () => {
    it('is one card with a row for each, and names the decision it answers', () => {
        render(SmallListCard, {
            props: { uxDecision: 'collection-display.stays-small' },
            slots: { default: '<li>One</li><li>Two</li>' },
        });
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        expect(screen.getByRole('list').getAttribute('data-ux-decision')).toBe('collection-display.stays-small');
    });
});
