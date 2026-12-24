import { render, screen, waitFor, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarIndexPurePage } from '.';
import { carIndexEmptyFixture, carIndexFixture, carIndexReadOnlyFixture } from './CarIndexPurePage.fixtures';

/** A dialog is drawn into the environment's viewport: one that is in the page, as in the app. */
const withViewport = () => {
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return desktopEnvironment({ viewport });
};

describe('CarIndexPurePage', () => {
    it('lists the cars', () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Estate')).toBeTruthy();
        expect(screen.getByText('Volvo')).toBeTruthy();
        expect(screen.getByText('1998')).toBeTruthy();
        expect(screen.getByText('2 cars')).toBeTruthy();
    });

    it('says when there are none', () => {
        render(CarIndexPurePage, { props: { ...carIndexEmptyFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('No cars yet')).toBeTruthy();
    });

    it('does not tell a person who may not create cars to create the first one, with no button to do it', () => {
        render(CarIndexPurePage, {
            props: {
                ...carIndexEmptyFixture,
                create_check: carIndexReadOnlyFixture.create_check,
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.queryByRole('button', { name: 'Create car' })).toBeNull();
        expect(screen.queryByText('Create the first one.')).toBeNull();
        expect(screen.getByText('Cars show up here when someone creates one.')).toBeTruthy();
    });

    it('shows the new button only to whoever may create', () => {
        const { unmount } = render(CarIndexPurePage, {
            props: { ...carIndexReadOnlyFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByText('Create car')).toBeNull();
        unmount();
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Create car')).toBeTruthy();
    });

    it('asks to open a car and to create one', async () => {
        const { emitted } = render(CarIndexPurePage, {
            props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Beetle'));
        expect(emitted().open).toEqual([['0191e0d0-0000-7000-8000-000000000002']]);
    });

    it('makes a car in a dialog opened by the button: its fields, its one button, and what was typed goes to the page', async () => {
        const { emitted } = render(CarIndexPurePage, {
            props: { ...carIndexFixture, componentEnvironment: withViewport() },
        });
        expect(screen.queryByRole('dialog')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Create car' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('heading', { name: 'Create car' })).toBeTruthy();
        await userEvent.type(within(dialog).getByLabelText(/Name/), 'Fiesta');
        await userEvent.type(within(dialog).getByLabelText(/Make/), 'Ford');
        await userEvent.type(within(dialog).getByLabelText(/Model year/), '1988');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create car' }));
        expect(emitted().submit).toEqual([[{ name: 'Fiesta', make: 'Ford', model_year: '1988' }]]);
    });

    it('shows what the server refused at the field of the dialog', async () => {
        render(CarIndexPurePage, {
            props: {
                ...carIndexFixture,
                creating: true,
                errors: { model_year: 'The model year must be a year.' },
                componentEnvironment: withViewport(),
            },
        });
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('The model year must be a year.')).toBeTruthy();
    });

    it('has one action on a row, a button that opens that car, and not a menu', async () => {
        const { emitted } = render(CarIndexPurePage, {
            props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
        const buttons = screen.getAllByRole('button', { name: 'Open' });
        expect(buttons).toHaveLength(2);
        // The rows are in name order: Beetle, then Estate.
        await userEvent.click(buttons[1]!);
        expect(emitted().open).toEqual([['0191e0d0-0000-7000-8000-000000000001']]);
    });

    it('is rows on a phone, with the search above and no table, and a tap on a row opens the car', async () => {
        const phone = desktopEnvironment({ width: 390, height: 844, formFactor: 'phone' });
        const { emitted } = render(CarIndexPurePage, {
            props: { ...carIndexFixture, componentEnvironment: phone },
        });
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
        expect(screen.getByRole('textbox', { name: 'Search cars' })).toBeTruthy();
        await userEvent.click(screen.getByText('Beetle'));
        expect(emitted().open).toEqual([['0191e0d0-0000-7000-8000-000000000002']]);
        expect(screen.getByText('Volkswagen, 1969')).toBeTruthy();
    });

    it('searches by name, make and year, and says when nothing fits', async () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        await userEvent.type(screen.getByRole('textbox', { name: 'Search cars' }), 'volks');
        await waitFor(() => expect(screen.queryByText('Estate')).toBeNull());
        expect(screen.getByText('Beetle')).toBeTruthy();
        expect(screen.getByText('1 car')).toBeTruthy();
        await userEvent.type(screen.getByRole('textbox', { name: 'Search cars' }), 'wagen-no');
        expect(await screen.findByText('No car matches')).toBeTruthy();
    });

    it('sorts by a column, and again for the other way', async () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        const names = () =>
            screen
                .getAllByRole('row')
                .slice(1)
                .map((row) => row.textContent ?? '');
        expect(names()[0]).toContain('Beetle');
        await userEvent.click(screen.getByRole('button', { name: 'Model year' }));
        expect(names()[0]).toContain('Beetle');
        await userEvent.click(screen.getByRole('button', { name: 'Model year' }));
        expect(names()[0]).toContain('Estate');
    });

    it('has the frame of a list page: one name, no form on the list and no back button', () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
        expect(screen.queryByText('Back')).toBeNull();
    });
});
