import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** actor_management/Activity: everything one actor did. It is reached from the users list; its path holds the actor's id. */
export class ActivityPage extends PageObject {
    readonly landmark = 'Activity';
    readonly path = '/app/settings/users';

    async assertShows(description: string): Promise<void> {
        await expect(this.page.getByText(description).first()).toBeVisible();
    }

    /** A table in a panel with its count at the foot, the name once, the trail as the way back and no back button. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('columnheader', { name: 'What happened' })).toBeVisible();
        await expect(this.page.getByText(/^\d+ events?$/)).toBeVisible();
        await expect(this.page.getByRole('heading', { level: 1, name: 'Activity' })).toHaveCount(1);
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Users' }),
        ).toBeVisible();
    }
}
