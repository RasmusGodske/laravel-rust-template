/**
 * LinkButton's fixtures: its variants, sizes and an external link as plain data, which the page's artboards and the
 * tests render. `label` is the link's text (its default slot); `before` and `after` put it in a sentence for the inline
 * size.
 */
import type { ButtonSize, ButtonVariants } from '@/stock-components/primitives/Button';

export interface LinkButtonStoryArgs {
    href: string;
    label: string;
    variant?: ButtonVariants['variant'];
    size?: ButtonSize;
    external?: boolean;
    /** Running text rendered before the link (inline-size stories only; not a prop). */
    before?: string;
    /** Running text rendered after the link (inline-size stories only; not a prop). */
    after?: string;
}

interface LinkButtonStory {
    name: string;
    args: LinkButtonStoryArgs;
}

/**
 * LinkButton axes: the Button `variant` / `size` it delegates to, and the
 * `external` flag (plain `<a target="_blank">` vs the injected SPA link). All
 * renders are visually a button-styled anchor.
 */
export const linkButtonStories: LinkButtonStory[] = [
    { name: 'Default', args: { href: '/invoices/42', label: 'View invoice' } },
    { name: 'Outline', args: { href: '/invoices', label: 'All invoices', variant: 'outline' } },
    { name: 'External', args: { href: 'https://example.com', label: 'Open docs', variant: 'outline', external: true } },
    { name: 'Small', args: { href: '/invoices/42', label: 'View', size: 'sm' } },
    {
        // size="inline": a link inside running text — no box, inherits the
        // sentence's font size and line height, baseline-aligned.
        name: 'InlineInText',
        args: {
            href: '/items?uses=list-price',
            label: 'See what uses it',
            variant: 'link',
            size: 'inline',
            before: "Can't be deleted while 5 items use it. ",
        },
    },
];
