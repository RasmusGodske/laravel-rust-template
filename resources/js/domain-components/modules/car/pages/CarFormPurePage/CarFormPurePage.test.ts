import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarFormPurePage } from '.';
import { carFormEditFixture, carFormNewFixture, noErrors } from './CarFormPurePage.fixtures';

describe('CarFormPurePage', () => {
    it('titles a new car and an edit differently', () => {
        const { unmount } = render(CarFormPurePage, {
            props: {
                ...carFormNewFixture,
                componentEnvironment: desktopEnvironment(),
                errors: noErrors,
                processing: false,
            },
        });
        expect(screen.getByRole('heading', { name: 'New car' })).toBeTruthy();
        unmount();
        render(CarFormPurePage, {
            props: {
                ...carFormEditFixture,
                componentEnvironment: desktopEnvironment(),
                errors: noErrors,
                processing: false,
            },
        });
        expect(screen.getByRole('heading', { name: 'Edit car' })).toBeTruthy();
    });

    it('says what a valid value looks like under each field, and has no Cancel (the trail is the way out)', () => {
        render(CarFormPurePage, {
            props: {
                ...carFormNewFixture,
                componentEnvironment: desktopEnvironment(),
                errors: noErrors,
                processing: false,
            },
        });
        expect(screen.getByText('What the car is called here, for example Family estate.')).toBeTruthy();
        expect(screen.getByText('Who made it, for example Volvo.')).toBeTruthy();
        expect(screen.getByText('The year it was built, for example 1998.')).toBeTruthy();
        expect(screen.getByText('A car of the fleet: its name, make and model year.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /cancel|back/i })).toBeNull();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
    });

    it('submits what was typed', async () => {
        const { emitted } = render(CarFormPurePage, {
            props: {
                ...carFormEditFixture,
                componentEnvironment: desktopEnvironment(),
                errors: noErrors,
                processing: false,
            },
        });
        const name = screen.getByLabelText(/Name/);
        await userEvent.clear(name);
        await userEvent.type(name, 'Wagon');
        await userEvent.click(screen.getByText('Save'));
        expect(emitted().submit).toEqual([[{ name: 'Wagon', make: 'Volvo', model_year: '1998' }]]);
    });

    it('shows what the server refused', () => {
        render(CarFormPurePage, {
            props: {
                ...carFormNewFixture,
                componentEnvironment: desktopEnvironment(),
                errors: { name: 'The name is required.' },
                processing: false,
            },
        });
        expect(screen.getByText('The name is required.')).toBeTruthy();
    });
});
