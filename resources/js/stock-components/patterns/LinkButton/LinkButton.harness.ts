import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { LinkButton } from './index';
import type { ButtonSize, ButtonVariants } from '@/stock-components/primitives/Button';

interface LinkButtonProps {
    href: string;
    variant?: ButtonVariants['variant'];
    size?: ButtonSize;
    external?: boolean;
}

/**
 * Test harness for the LinkButton pattern (page-object analogue). Rendered
 * standalone — no host link is provided — so in-app links fall back to a plain
 * `<a>` (see design-system/lib/link.ts).
 */
interface LinkButtonHarness extends RenderResult {
    link(): HTMLAnchorElement;
    text(): string;
    href(): string | null;
    opensInNewTab(): boolean;
}

/** Render a LinkButton with the given props and slot label. */
export function renderLinkButton(props: LinkButtonProps, label = 'View invoice'): LinkButtonHarness {
    const utils = render(LinkButton, { props: props, slots: { default: () => label } });
    const link = () => within(utils.container as HTMLElement).getByRole('link') as HTMLAnchorElement;

    return {
        ...utils,
        link,
        text: () => link().textContent?.trim() ?? '',
        href: () => link().getAttribute('href'),
        opensInNewTab: () => link().getAttribute('target') === '_blank',
    };
}
