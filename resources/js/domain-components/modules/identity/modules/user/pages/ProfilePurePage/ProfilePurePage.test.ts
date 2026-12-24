import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ProfilePurePage } from '.';
import { profileFixture } from './ProfilePurePage.fixtures';

describe('ProfilePurePage', () => {
    it('shows who is signed in and sends the new name', async () => {
        const { emitted } = render(ProfilePurePage, {
            props: { ...profileFixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('ada@example.com')).toBeTruthy();
        const name = screen.getByLabelText(/Name/);
        await userEvent.clear(name);
        await userEvent.type(name, 'Ada King');
        await userEvent.click(screen.getByText('Save'));
        expect(emitted().submit).toEqual([['Ada King']]);
    });

    it('says what the name is for, and has no Cancel', () => {
        render(ProfilePurePage, {
            props: { ...profileFixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('The name other people in this service see for you.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /cancel|back/i })).toBeNull();
    });

    it('shows what the server refused, beside the field', () => {
        render(ProfilePurePage, {
            props: {
                ...profileFixture,
                errors: { name: 'The name is too long.' },
                processing: false,
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getByText('The name is too long.')).toBeTruthy();
    });
});
