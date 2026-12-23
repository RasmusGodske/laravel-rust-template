import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarIndexPurePage } from '.';
import { carIndexEmptyFixture, carIndexFixture, carIndexReadOnlyFixture } from './CarIndexPurePage.fixtures';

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

    it('offers the first car in the empty state, to whoever may create', async () => {
        const { emitted, unmount } = render(CarIndexPurePage, {
            props: { ...carIndexEmptyFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getAllByRole('button', { name: 'New car' })).toHaveLength(2);
        await userEvent.click(screen.getAllByRole('button', { name: 'New car' })[1]!);
        expect(emitted().create).toHaveLength(1);
        unmount();
        render(CarIndexPurePage, {
            props: {
                ...carIndexEmptyFixture,
                create_check: carIndexReadOnlyFixture.create_check,
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.queryByRole('button', { name: 'New car' })).toBeNull();
    });

    it('shows the new button only to whoever may create', () => {
        const { unmount } = render(CarIndexPurePage, {
            props: { ...carIndexReadOnlyFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByText('New car')).toBeNull();
        unmount();
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('New car')).toBeTruthy();
    });

    it('asks to open a car and to create one', async () => {
        const { emitted } = render(CarIndexPurePage, {
            props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('New car'));
        await userEvent.click(screen.getByText('Beetle'));
        expect(emitted().create).toHaveLength(1);
        expect(emitted().open).toEqual([['0191e0d0-0000-7000-8000-000000000002']]);
    });

    it('searches by name, make and year, and says when nothing fits', async () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        await userEvent.type(screen.getByRole('textbox', { name: 'Search cars' }), 'volks');
        await waitFor(() => expect(screen.queryByText('Estate')).toBeNull());
        expect(screen.getByText('Beetle')).toBeTruthy();
        expect(screen.getByText('1 car')).toBeTruthy();
        await userEvent.type(screen.getByRole('textbox', { name: 'Search cars' }), 'wagen-no');
        expect(await screen.findByText('No car matches')).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
        expect(await screen.findByText('Estate')).toBeTruthy();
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
