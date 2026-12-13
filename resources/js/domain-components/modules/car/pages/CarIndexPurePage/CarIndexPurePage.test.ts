import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { CarIndexPurePage } from '.';
import { carIndexEmptyFixture, carIndexFixture, carIndexReadOnlyFixture } from './CarIndexPurePage.fixtures';

describe('CarIndexPurePage', () => {
    it('lists the cars', () => {
        render(CarIndexPurePage, { props: { ...carIndexFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Estate')).toBeTruthy();
        expect(screen.getByText('Volvo, 1998')).toBeTruthy();
    });

    it('says when there are none', () => {
        render(CarIndexPurePage, { props: { ...carIndexEmptyFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('No cars yet')).toBeTruthy();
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
        await userEvent.click(screen.getAllByText('Open')[1]!);
        expect(emitted().create).toHaveLength(1);
        expect(emitted().open).toEqual([['0191e0d0-0000-7000-8000-000000000002']]);
    });
});
