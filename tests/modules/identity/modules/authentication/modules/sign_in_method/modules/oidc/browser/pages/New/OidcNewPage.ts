import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** identity/authentication/sign_in_method/oidc/New: the form that adds a provider (domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/pages/OidcNewPurePage). */
export class OidcNewPage extends PageObject {
    readonly landmark = 'Create provider';
    readonly path = '/app/settings/sign-in/oidc/create';

    async add(provider: {
        label: string;
        key: string;
        issuer: string;
        clientId: string;
        secret: string;
    }): Promise<void> {
        await this.field('Button label').fill(provider.label);
        await this.field('Key').fill(provider.key);
        await this.field('Issuer').fill(provider.issuer);
        await this.field('Client id').fill(provider.clientId);
        await this.field('Client secret').fill(provider.secret);
        await this.button('Create provider').click();
    }
}
