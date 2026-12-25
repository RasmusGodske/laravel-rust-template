import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** identity/authentication/sign_in_method/oidc/Index: the OpenID Connect providers (domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcIndexPurePage). */
export class OidcIndexPage extends PageObject {
    readonly landmark = 'OpenID Connect providers';
    readonly path = '/app/settings/sign-in/oidc';

    async addProvider(): Promise<void> {
        await this.page.getByRole('link', { name: /Create provider/ }).click();
    }

    async open(label: string): Promise<void> {
        await this.page.getByRole('link', { name: label, exact: true }).click();
    }

    async assertListed(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true })).toBeVisible();
    }

    async assertNotListed(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
    }

    /** The trail starts at Settings and passes through Sign-in; there is no back button. */
    async assertTrailFromSettings(): Promise<void> {
        const trail = this.page.getByRole('navigation', { name: 'Breadcrumb' });
        await expect(trail.getByRole('link', { name: 'Settings' })).toBeVisible();
        await expect(trail.getByRole('link', { name: 'Sign-in' })).toBeVisible();
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
    }
}
