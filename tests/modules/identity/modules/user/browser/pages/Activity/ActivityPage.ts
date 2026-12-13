import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** actor_management/Activity: everything one actor did. It is reached from the users list; its path holds the actor's id. */
export class ActivityPage extends PageObject {
    readonly landmark = 'Activity';
    readonly path = '/adm/users';

    async assertShows(description: string): Promise<void> {
        await expect(this.page.getByText(description).first()).toBeVisible();
    }
}
