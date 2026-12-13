import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ProfilePurePage } from '.';
import { profileFixture } from './ProfilePurePage.fixtures';

describe('ProfilePurePage', () => {
    it('shows who is signed in and sends the new name', async () => {
        const { emitted } = render(ProfilePurePage, {
            props: { ...profileFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('ada@example.com')).toBeTruthy();
        const name = screen.getByLabelText(/Name/);
        await userEvent.clear(name);
        await userEvent.type(name, 'Ada King');
        await userEvent.click(screen.getByText('Save'));
        expect(emitted().submit).toEqual([['Ada King']]);
    });
});
