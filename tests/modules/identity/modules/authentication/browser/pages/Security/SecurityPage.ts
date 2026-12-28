import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** authentication/Security (Sign-in and security): how someone signs in, their factors, where they are signed in, their connected apps and their API tokens. */
export class SecurityPage extends PageObject {
    readonly landmark = 'Sign-in and security';
    readonly path = '/app/settings/security';

    /** The page of one job (`tokens`, `sessions`, ...), reached from the card that names it. */
    async openSection(section: string): Promise<void> {
        await this.page.goto(`${this.path}/${section}`);
        await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    async makeToken(name: string, days = 30): Promise<void> {
        await this.button('Create API token').first().click();
        const dialog = this.page.getByRole('dialog');
        await dialog.getByLabel('Token name').fill(name);
        await dialog.getByLabel('Days it lasts').fill(String(days));
        await dialog.getByRole('button', { name: 'Create API token' }).click();
    }

    async assertTokenListed(name: string): Promise<void> {
        await expect(this.page.getByText(name).first()).toBeVisible();
    }

    /** On a phone a list is rows that say every fact, not a table that is cut off (`collection-display.can-grow@phone`). */
    async assertRowsAndNotATable(section: string, facts: string[]): Promise<void> {
        await expect(this.page.getByRole('table')).toHaveCount(0);
        const rows = this.page.getByTestId(section);
        await expect(rows.locator('li').first()).toBeVisible();
        for (const fact of facts) await expect(rows.getByText(fact, { exact: true }).first()).toBeVisible();
        // Nothing is cut off at the right edge of the window.
        const window = this.page.viewportSize()!;
        const box = await rows.boundingBox();
        expect(box!.x + box!.width, 'the rows are inside the window').toBeLessThanOrEqual(window.width + 1);
    }

    /** The cards of the overview are compact rows on a phone: at least two fit on the screen. */
    async assertCardsAreCompact(): Promise<void> {
        const cards = this.page.getByRole('link').filter({ has: this.page.locator('p.font-semibold') });
        const first = await cards.nth(0).boundingBox();
        const second = await cards.nth(1).boundingBox();
        expect(first!.height, 'a card is a row, not a tall card').toBeLessThan(120);
        expect(second!.y + second!.height).toBeLessThan(this.page.viewportSize()!.height);
    }

    /** Opens the dialog that makes a passkey, names it and presses the button that asks the browser. */
    async startMakingAPasskey(name: string): Promise<void> {
        await this.page.getByRole('button', { name: 'Create passkey' }).first().click();
        const dialog = this.page.getByRole('dialog');
        await dialog.getByLabel('Name this passkey').fill(name);
        await dialog.getByRole('button', { name: 'Create passkey' }).click();
    }

    async assertWaitingForThePasskeyToBeMade(): Promise<void> {
        await expect(this.page.getByRole('dialog').getByTestId('passkey-waiting')).toBeVisible();
    }

    /** A plain Cancel: the dialog stays, says nothing in red, and its button makes the passkey on a second try. */
    async cancelMakingTheAPasskey(): Promise<void> {
        const dialog = this.page.getByRole('dialog');
        await dialog.getByTestId('passkey-cancel').click();
        await expect(dialog.getByTestId('passkey-waiting')).toHaveCount(0);
        await expect(dialog.getByRole('alert')).toHaveCount(0);
    }

    async tryMakingTheAPasskeyAgain(): Promise<void> {
        await this.page.getByRole('dialog').getByRole('button', { name: 'Create passkey' }).click();
    }

    async assertPasskeyListed(name: string): Promise<void> {
        await expect(this.page.getByText(name).first()).toBeVisible();
    }
}
