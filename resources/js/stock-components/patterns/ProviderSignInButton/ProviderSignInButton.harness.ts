import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { ProviderSignInButton } from './index';

/** Test harness for ProviderSignInButton: queries by role and accessible text, scoped to the rendered container. */
interface ProviderSignInButtonHarness extends RenderResult {
    /** The link the button is: a real anchor to the provider's sign-in. */
    link(): HTMLAnchorElement;
}

interface ProviderSignInButtonOptions {
    provider?: 'google' | 'microsoft';
    href?: string;
    attrs?: Record<string, unknown>;
}

export function renderProviderSignInButton(options: ProviderSignInButtonOptions = {}): ProviderSignInButtonHarness {
    const { provider = 'google', href = '/auth/google', attrs = {} } = options;
    const utils = render(ProviderSignInButton, { props: { provider, href }, attrs });

    return {
        ...utils,
        link: () => within(utils.container as HTMLElement).getByRole('link') as HTMLAnchorElement,
    };
}
