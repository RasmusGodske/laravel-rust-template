import { expect, type Page } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** user/Profile: personal settings. */
export class ProfilePage extends PageObject {
    readonly landmark = 'Personal settings';
    readonly path = '/app/settings/profile';

    /** The page names itself once, in its own header: the bar above holds no second copy (a phone showed it twice). */
    async assertNamedOnce(): Promise<void> {
        await expect(this.page.getByText('Personal settings', { exact: true })).toHaveCount(1);
    }

    async rename(name: string): Promise<void> {
        await this.field('Name').fill(name);
        await this.button('Save').click();
    }

    async currentName(): Promise<string> {
        return this.field('Name').inputValue();
    }

    /** What came of saving is said in a toast in the corner (UX decision `action-feedback.worked`), and not in a banner in the page. */
    async assertSavedInAToast(): Promise<void> {
        const toast = this.page.getByTestId('toast-region').getByRole('status');
        await expect(toast).toContainText(/saved/i);
        await expect(toast).toHaveAttribute('data-ux-decision', 'action-feedback.worked');
        await expect(this.page.getByRole('status').filter({ hasText: /saved/i })).toHaveCount(1);
    }

    /** The same message after a second save is a second toast: each answer is shown. */
    async assertSavedTwice(): Promise<void> {
        await expect(
            this.page.getByTestId('toast-region').getByRole('status').filter({ hasText: /saved/i }),
        ).toHaveCount(2);
    }

    /** A rejected save is said at the name field and stays there until the name is put right: nothing is saved and no toast says it was. */
    async assertRefusedAtTheNameField(): Promise<void> {
        await expect(
            this.page
                .getByText(/name/i)
                .filter({ hasText: /required|empty|must|may not|cannot/i })
                .first(),
        ).toBeVisible();
        await expect(this.page.getByTestId('toast-region').getByRole('status')).toHaveCount(0);
    }

    /** The toast is in the window's lower corner, on the end side, and covers none of the page's controls (the Save button above all). */
    async assertToastClearOfTheControls(): Promise<void> {
        const toast = this.page.getByTestId('toast-region').getByRole('status').first();
        await expect(toast).toBeVisible();
        const box = async (locator: ReturnType<Page['locator']>) => {
            const found = await locator.boundingBox();
            expect(found, 'the element has a place on the screen').not.toBeNull();
            return found!;
        };
        const toastBox = await box(toast);
        const saveBox = await box(this.button('Save'));
        const window = this.page.viewportSize()!;
        const overlaps =
            toastBox.x < saveBox.x + saveBox.width &&
            saveBox.x < toastBox.x + toastBox.width &&
            toastBox.y < saveBox.y + saveBox.height &&
            saveBox.y < toastBox.y + toastBox.height;
        expect(
            overlaps,
            `the toast ${JSON.stringify(toastBox)} covers the Save button ${JSON.stringify(saveBox)}`,
        ).toBe(false);
        expect(toastBox.y + toastBox.height, 'the toast is at the foot of the window').toBeGreaterThan(
            window.height - 80,
        );
        expect(toastBox.x + toastBox.width, 'the toast is at the end side of the window').toBeGreaterThan(
            window.width - 40,
        );
    }
}
