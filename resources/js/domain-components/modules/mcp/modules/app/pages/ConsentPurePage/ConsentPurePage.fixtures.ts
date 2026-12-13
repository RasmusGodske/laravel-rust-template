import type { McpAppConsent } from '@/domain-components/modules/mcp/modules/app/generated/pages';

export const consentFixture: McpAppConsent = {
    breadcrumbs: [{ label: 'Connect an app', href: null }],
    client_name: 'Example client',
    client_id: 'c1',
    redirect_uri: 'http://127.0.0.1:3000/callback',
    state: 'xyz',
    code_challenge: 'abc',
};
