import type { Page } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** mcp_app/Consent: where a person lets an MCP client act as them. The client is registered the way a real one is. */
export class ConsentPage extends PageObject {
    readonly landmark = 'Connect an app';
    readonly path = '/app/oauth/authorize';

    private static readonly REDIRECT = 'http://127.0.0.1:7777/callback';

    /** Registers a client over the OAuth server's own endpoint and opens the consent page it leads to. */
    static async openFor(page: Page, clientName: string): Promise<ConsentPage> {
        const registered = await page.request.post('/api/oauth/register', {
            data: { client_name: clientName, redirect_uris: [ConsentPage.REDIRECT] },
        });
        const { client_id: clientId } = (await registered.json()) as { client_id: string };
        const query = new URLSearchParams({
            client_id: clientId,
            redirect_uri: ConsentPage.REDIRECT,
            response_type: 'code',
            code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
            code_challenge_method: 'S256',
            state: 'smoke',
        });
        const consent = new ConsentPage(page);
        await consent.visit(`/app/oauth/authorize?${query}`);
        return consent;
    }

    async assertAsksOnBehalfOf(clientName: string): Promise<void> {
        await this.page.getByText(`${clientName} asks to act as you.`).waitFor();
    }
}
