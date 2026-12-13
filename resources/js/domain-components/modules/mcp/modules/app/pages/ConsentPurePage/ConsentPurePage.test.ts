import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ConsentPurePage } from '.';
import { consentFixture } from './ConsentPurePage.fixtures';

describe('ConsentPurePage', () => {
    it('names the client that asks', () => {
        render(ConsentPurePage, { props: { ...consentFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Example client asks to act as you.')).toBeTruthy();
    });

    it('allows and refuses', async () => {
        const { emitted } = render(ConsentPurePage, {
            props: { ...consentFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Allow'));
        await userEvent.click(screen.getByText('Refuse'));
        expect(emitted().decide).toEqual([[true], [false]]);
    });
});
