import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { PhonesPurePage } from '.';
import { noPhonesFixture, phonesFixture } from './PhonesPurePage.fixtures';

describe('PhonesPurePage', () => {
    it('lists the phones and offers to sign out only one that is still signed in', () => {
        render(PhonesPurePage, { props: { ...phonesFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText(/Ada's phone/)).toBeTruthy();
        expect(screen.getByText(/signed out/)).toBeTruthy();
        expect(screen.getAllByRole('button', { name: 'Sign out' })).toHaveLength(1);
    });

    it('asks to sign a phone out', async () => {
        const { emitted } = render(PhonesPurePage, {
            props: { ...phonesFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
        expect(emitted().revoke).toEqual([['p1']]);
    });

    it('says so when there is no phone yet', () => {
        render(PhonesPurePage, { props: { ...noPhonesFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText(/No phone yet/)).toBeTruthy();
    });
});
