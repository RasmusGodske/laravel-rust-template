import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { Inbox } from 'lucide-vue-next';
import { LinkCard } from './index';

/**
 * Test harness for the LinkCard pattern — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 */
interface LinkCardHarness extends RenderResult {
    link(title: string): HTMLElement;
    title(text: string): HTMLElement;
    description(text: string): HTMLElement | null;
    count(): string | null;
}

interface LinkCardOptions {
    href?: string;
    description?: string;
    count?: number;
}

function linkCardApi(utils: RenderResult): LinkCardHarness {
    const scope = () => utils.container as HTMLElement;

    return {
        ...utils,
        link: (title: string) => within(scope()).getByRole('link', { name: new RegExp(`^${title}`) }),
        title: (text: string) => within(scope()).getByText(text) as HTMLElement,
        description: (text: string) => within(scope()).queryByText(text) as HTMLElement | null,
        // The count is the link's text after the title and description; read it from the
        // accessible name so the test stays independent of the badge's markup.
        count: () => {
            const linkText = within(scope()).getByRole('link').textContent ?? '';
            const trailingNumber = /(\d+)\s*$/.exec(linkText);
            return trailingNumber === null ? null : trailingNumber[1];
        },
    };
}

/** Render LinkCard with an Inbox icon and given options. */
export function renderLinkCard(title: string, options: LinkCardOptions = {}): LinkCardHarness {
    const { href = '/settings', description, count } = options;
    return linkCardApi(
        render(LinkCard, {
            props: {
                href,
                icon: Inbox,
                title,
                ...(description !== undefined && { description }),
                ...(count !== undefined && { count }),
            },
        }),
    );
}
