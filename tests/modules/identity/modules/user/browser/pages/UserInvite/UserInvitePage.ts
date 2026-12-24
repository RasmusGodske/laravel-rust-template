import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** identity/user/UserInvite: the page that invites a user (domain-components/modules/identity/modules/user/pages/UserInvitePurePage). */
export class UserInvitePage extends PageObject {
    readonly landmark = 'Invite a user';
    readonly path = '/app/settings/users/create';

    async invite(person: { name: string; email: string }): Promise<void> {
        await this.field('Name').fill(person.name);
        await this.field('Email').fill(person.email);
        await this.button('Invite').click();
    }

    /** The trail above the page is the way back: no back button and no cancel of its own. */
    async assertNoBackButton(): Promise<void> {
        await expect(this.page.getByRole('button', { name: /back|cancel/i })).toHaveCount(0);
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Users' }),
        ).toBeVisible();
    }

    async goBackByTheTrail(): Promise<void> {
        await this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Users' }).click();
    }
}
