import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ServiceAccountNewPurePage } from '.';
import { serviceAccountNewClosedFixture, serviceAccountNewFixture } from './ServiceAccountNewPurePage.fixtures';

const show = (fixture = serviceAccountNewFixture, extra = {}) =>
    render(ServiceAccountNewPurePage, {
        props: { ...fixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment(), ...extra },
    });

describe('ServiceAccountNewPurePage', () => {
    it('is a page of its own with the name and a button named for what it does, and no back button', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Create service account');
        expect(screen.getByLabelText(/Name/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: /back|cancel/i })).toBeNull();
    });

    it('asks to make the account with the name typed', async () => {
        const { emitted } = show();
        await userEvent.type(screen.getByLabelText(/Name/), 'Reporter');
        await userEvent.click(screen.getByRole('button', { name: 'Create' }));
        expect(emitted().create).toEqual([['Reporter']]);
    });

    it('shows what the server said was wrong, and says why when it is not allowed', () => {
        const { unmount } = show(serviceAccountNewFixture, { errors: { name: 'The name is required.' } });
        expect(screen.getByText('The name is required.')).toBeTruthy();
        unmount();
        show(serviceAccountNewClosedFixture);
        expect(screen.getByText('Only an admin can manage service accounts.')).toBeTruthy();
    });
});
