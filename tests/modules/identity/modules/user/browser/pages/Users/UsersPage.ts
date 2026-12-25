import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** identity/user/Users: the admin's list of users (domain-components/modules/identity/modules/user/pages/UsersPurePage). */
export class UsersPage extends PageObject {
    readonly landmark = 'Users';
    readonly path = '/app/settings/users';

    private row(email: string) {
        return this.page.getByRole('row').filter({ hasText: email });
    }

    /** Chooses an entry of the row's menu: what the buttons on a row once were. */
    private async choose(email: string, entry: string): Promise<void> {
        await this.row(email).getByRole('button', { name: 'Actions' }).click();
        await this.page.getByRole('menuitem', { name: entry }).click();
    }

    /** Opens the activity of the user with this email. */
    async openActivityOf(email: string): Promise<void> {
        await this.choose(email, 'Activity');
    }

    /** Opens the two-factor page of the user with this email. */
    async openTwoFactorOf(email: string): Promise<void> {
        await this.choose(email, 'Two-factor');
    }

    /** The activity page of a person is open: its address holds the actor's id. */
    async assertActivityPageOpen(): Promise<void> {
        await this.assertPath(/\/app\/settings\/users\/[0-9a-f-]{36}\/activity/);
    }

    private dialog() {
        return this.page.getByRole('dialog');
    }

    /** Invites a person the way a person does: a dialog over the list (`form-placement.small`), not a page of its own. */
    async invite(person: { name: string; email: string }): Promise<void> {
        await this.button('Invite a user').click();
        await expect(this.dialog()).toBeVisible();
        await this.dialog().getByLabel(/^Name/).fill(person.name);
        await this.dialog()
            .getByLabel(/^Email/)
            .fill(person.email);
        await this.dialog().getByRole('button', { name: 'Invite', exact: true }).click();
        await expect(this.dialog()).toHaveCount(0);
    }

    /** An invitation the server refuses (here: no name) says so at the field, and the dialog stays open. */
    async inviteRefusedAtAField(person: { name: string; email: string }): Promise<void> {
        await this.button('Invite a user').click();
        await this.dialog().getByLabel(/^Name/).fill(person.name);
        await this.dialog()
            .getByLabel(/^Email/)
            .fill(person.email);
        await this.dialog().getByRole('button', { name: 'Invite', exact: true }).click();
        await expect(this.dialog().getByRole('alert').first()).toBeVisible();
    }

    /** Cancel, then open the dialog anew: it is empty, and what the server refused last time is not shown again. */
    async assertReopensEmptyAndWithoutTheRefusal(): Promise<void> {
        await this.dialog().getByRole('button', { name: 'Cancel' }).click();
        await expect(this.dialog()).toHaveCount(0);
        await this.button('Invite a user').click();
        await expect(this.dialog().getByLabel(/^Email/)).toHaveValue('');
        await expect(this.dialog().getByRole('alert')).toHaveCount(0);
    }

    /** The dialog has a Cancel that closes it and leaves the list as it was. */
    async assertInviteCanBeCancelled(): Promise<void> {
        await this.button('Invite a user').click();
        await this.dialog().getByRole('button', { name: 'Cancel' }).click();
        await expect(this.dialog()).toHaveCount(0);
    }

    /** The question that is asked before a person is erased (an alert dialog). */
    private confirmation() {
        return this.page.getByRole('alertdialog');
    }

    /** Chooses Erase in the row's menu: nothing goes yet, a dialog asks first and names what goes with it. */
    async startErasing(email: string, name?: string): Promise<void> {
        await this.choose(email, 'Erase');
        // The question is titled with the person, not with the act.
        if (name) await expect(this.confirmation().getByRole('heading', { name: `Erase ${name}?` })).toBeVisible();
        await expect(this.confirmation()).toBeVisible();
        await expect(this.confirmation().getByText(/removed for good/)).toBeVisible();
    }

    async keepThem(): Promise<void> {
        await this.confirmation().getByRole('button', { name: 'Keep them' }).click();
        await expect(this.confirmation()).toHaveCount(0);
    }

    async eraseForGood(): Promise<void> {
        await this.confirmation().getByRole('button', { name: 'Erase for good' }).click();
        await expect(this.confirmation()).toHaveCount(0);
    }

    async assertErased(email: string): Promise<void> {
        await expect(this.page.getByText('Erased', { exact: true }).first()).toBeVisible();
        await expect(this.row(email)).toHaveCount(0);
    }

    async search(text: string): Promise<void> {
        await this.page.getByRole('textbox', { name: 'Search users' }).fill(text);
    }

    async assertListed(email: string): Promise<void> {
        await expect(this.row(email)).toBeVisible();
    }

    async assertNotListed(email: string): Promise<void> {
        await expect(this.row(email)).toHaveCount(0);
    }

    /** A table in a panel with its count at the foot, the name once, and no back button and no form on the list. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
        await expect(this.page.getByText(/^\d+ users?$/)).toBeVisible();
        await expect(this.page.getByRole('heading', { level: 1, name: 'Users' })).toHaveCount(1);
        // The trail above the page starts at Settings, where its card is.
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Settings' }),
        ).toBeVisible();
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
        await expect(this.page.getByLabel('Email', { exact: true })).toHaveCount(0);
    }

    /** Opens the address and sees that it is refused: an ordinary person is not let into the people's page. */
    async assertRefused(): Promise<void> {
        const response = await this.page.goto(this.path);
        expect(response?.status()).toBe(403);
    }

    /** The old address of the administration: where it leads now. */
    async openOldAddress(): Promise<void> {
        await this.go('/adm/users');
    }

    /** The page is in the ordinary frame: its sidebar is the app's, and the old administration's sidebar is not there. */
    async assertInTheOrdinaryFrame(): Promise<void> {
        const sidebar = this.page.locator('[data-sidebar="sidebar"]').first();
        await expect(sidebar.getByRole('link', { name: 'Cars', exact: true })).toBeVisible();
        await expect(sidebar.getByRole('link', { name: 'Settings', exact: true })).toBeVisible();
        await expect(this.page.getByText(/ administration$/)).toHaveCount(0);
    }

    async goBackToSettingsByTheTrail(): Promise<void> {
        await this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Settings' }).click();
    }
}
