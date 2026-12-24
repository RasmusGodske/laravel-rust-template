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
