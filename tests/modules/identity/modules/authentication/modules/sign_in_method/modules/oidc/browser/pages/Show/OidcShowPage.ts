import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** identity/authentication/sign_in_method/oidc/Show: one provider (domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcShowPurePage). */
export class OidcShowPage extends PageObject {
    readonly path = '/app/settings/sign-in/oidc';

    constructor(
        page: ConstructorParameters<typeof PageObject>[0],
        readonly landmark: string,
    ) {
        super(page);
    }

    async assertKeyIsFixedAndSecretOnlySet(): Promise<void> {
        await expect(this.field('Key')).toBeDisabled();
        await expect(this.field('Client secret')).toHaveValue('');
        await expect(this.page.getByText('Set', { exact: true })).toBeVisible();
    }

    async rename(label: string): Promise<void> {
        await this.field('Button label').fill(label);
        await this.button('Save').click();
    }

    async remove(): Promise<void> {
        const label = await this.page.getByRole('heading', { level: 1 }).innerText();
        // Removing is in the page's Actions menu, and asks once more in a dialog that names what stops working.
        await this.button('Actions').click();
        await this.page.getByRole('menuitem', { name: 'Remove provider' }).click();
        // The question is titled with the provider, not with the act.
        await expect(
            this.page.getByRole('alertdialog').getByRole('heading', { name: `Remove ${label}?` }),
        ).toBeVisible();
        await this.page.getByRole('button', { name: 'Remove the provider' }).click();
    }
}
