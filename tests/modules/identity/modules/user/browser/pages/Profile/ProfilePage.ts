import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** user/Profile: personal settings. */
export class ProfilePage extends PageObject {
    readonly landmark = 'Personal settings';
    readonly path = '/app/settings/profile';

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
}
