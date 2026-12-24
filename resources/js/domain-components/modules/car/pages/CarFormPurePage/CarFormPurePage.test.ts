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
        expect(screen.getByRole('heading', { name: 'Create car' })).toBeTruthy();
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

    it('finishes making a car with "Create car" and changing one with "Save"', () => {
        const environment = desktopEnvironment();
        const { unmount } = render(CarFormPurePage, {
            props: { ...carFormNewFixture, componentEnvironment: environment, errors: noErrors, processing: false },
        });
        expect(screen.getByRole('button', { name: 'Create car' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
        unmount();
        render(CarFormPurePage, {
            props: { ...carFormEditFixture, componentEnvironment: environment, errors: noErrors, processing: false },
        });
        expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Create car' })).toBeNull();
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
