import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { PersonFactorsPurePage } from '.';
import { personFactorsFixture, personFactorsStaleFixture } from './PersonFactorsPurePage.fixtures';

describe('PersonFactorsPurePage', () => {
    it('lists the factors and the activity', () => {
        render(PersonFactorsPurePage, {
            props: { ...personFactorsFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getAllByText('Retire')).toHaveLength(2);
        expect(screen.getByText(/used \(passkey\)/)).toBeTruthy();
    });

    it('retires one factor, or resets them all', async () => {
        const { emitted } = render(PersonFactorsPurePage, {
            props: { ...personFactorsFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getAllByText('Retire')[1]!);
        await userEvent.click(screen.getByText('Reset all two-factor'));
        expect(emitted().retire).toEqual([['f2']]);
        expect(emitted().resetAll).toHaveLength(1);
    });

    it('is disabled with the reason when the admin has not verified recently', () => {
        render(PersonFactorsPurePage, {
            props: { ...personFactorsStaleFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText("Verify it's you first.")).toBeTruthy();
        expect((screen.getAllByText('Retire')[0]!.closest('button') as HTMLButtonElement).disabled).toBe(true);
    });

    it('writes the times of a factor as people read them, not as the server stored them', () => {
        render(PersonFactorsPurePage, {
            props: { ...personFactorsFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByText(/2026-01-14/)).toBeNull();
    });
});
