import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';
import { screen, waitFor } from '@testing-library/vue';
import { giveElementsAPlace } from './withLayout';

/**
 * The canonical Select's list is a popup that needs a layout engine to open, so a component test that wants "choose X
 * in this select" opens it as a person does, with elements given a place, and presses the option. A harness calls
 * this instead of firing a change event on a native `<select>`.
 */
export async function pickSelectOption(control: HTMLElement, label: string): Promise<void> {
    const restoreLayout = giveElementsAPlace();
    try {
        await userEvent.click(control);
        await userEvent.click(await screen.findByRole('option', { name: label }));
        await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
    } finally {
        restoreLayout();
    }
}

/** The labels of the options the select offers (it is opened, read and closed again). */
export async function selectOptionLabels(control: HTMLElement): Promise<string[]> {
    const restoreLayout = giveElementsAPlace();
    try {
        await userEvent.click(control);
        const labels = (await screen.findAllByRole('option')).map(option => option.textContent?.trim() ?? '');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('option')).toBeNull());

        return labels;
    } finally {
        restoreLayout();
    }
}
