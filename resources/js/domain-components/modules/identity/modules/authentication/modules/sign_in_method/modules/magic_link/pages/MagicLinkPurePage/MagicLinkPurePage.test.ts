import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { MagicLinkPurePage } from '.';
import { magicLinkFixture, magicLinkSpentFixture } from './MagicLinkPurePage.fixtures';

describe('MagicLinkPurePage', () => {
    it('asks to confirm a live link', async () => {
        const { emitted } = render(MagicLinkPurePage, {
            props: { ...magicLinkFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Continue'));
        expect(emitted().confirm).toHaveLength(1);
    });

    it('says a spent link no longer works', () => {
        render(MagicLinkPurePage, { props: { ...magicLinkSpentFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText(/no longer works/)).toBeTruthy();
        expect(screen.queryByText('Continue')).toBeNull();
    });
});
