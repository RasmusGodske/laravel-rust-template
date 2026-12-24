import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarShowPurePage } from '.';
import { carShowFixture, carShowReadOnlyFixture } from './CarShowPurePage.fixtures';

describe('CarShowPurePage', () => {
    it('shows the car', () => {
        render(CarShowPurePage, { props: { ...carShowFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByRole('heading', { name: 'Estate' })).toBeTruthy();
        expect(screen.getByText('1998')).toBeTruthy();
    });

    it('shows edit disabled, with the reason, when this car may not be changed', () => {
        render(CarShowPurePage, { props: { ...carShowReadOnlyFixture, componentEnvironment: desktopEnvironment() } });
        const edit = screen.getByRole('button', { name: 'Edit' }) as HTMLButtonElement;
        expect(edit.disabled).toBe(true);
        expect(edit.title).toBe('This car cannot be changed.');
        // On a phone a tooltip cannot be read: the reason is also written under the title, and a container query hides it on a wide screen.
        expect(screen.getByText('This car cannot be changed.').className).toContain('@md:hidden');
    });

    it('asks to edit the car', async () => {
        const { emitted } = render(CarShowPurePage, {
            props: { ...carShowFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Edit'));
        expect(emitted().edit).toEqual([['0191e0d0-0000-7000-8000-000000000001']]);
    });
});
