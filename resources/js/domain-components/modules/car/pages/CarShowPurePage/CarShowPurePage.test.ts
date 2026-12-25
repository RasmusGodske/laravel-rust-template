import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarShowPurePage } from '.';
import { carShowFixture, carShowReadOnlyFixture } from './CarShowPurePage.fixtures';

/** A dialog is drawn into the environment's viewport: one that is in the page, as in the app. */
const withViewport = () => {
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return desktopEnvironment({ viewport });
};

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
        // On a phone a tooltip cannot be read: the reason is also written on the page.
        expect(screen.getByText('This car cannot be changed.')).toBeTruthy();
    });

    it('changes the car in a dialog opened by Edit: the fields start with the car, and what was typed goes to the page', async () => {
        const { emitted } = render(CarShowPurePage, {
            props: { ...carShowFixture, componentEnvironment: withViewport() },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('heading', { name: 'Edit car' })).toBeTruthy();
        const make = within(dialog).getByLabelText(/Make/) as HTMLInputElement;
        expect(make.value).toBe(carShowFixture.car.make);
        await userEvent.clear(make);
        await userEvent.type(make, 'Saab');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
        expect(emitted().update).toEqual([[expect.objectContaining({ make: 'Saab' })]]);
    });
});
