/**
 * our own Button sizes, layered on top of the shadcn size taxonomy —
 * framework-neutral. No Vue, no
 * React, no runtime logic; just Tailwind strings.
 *
 * shadcn `ui/button` stays pristine (upstream-updatable), so sizes that don't
 * belong upstream live here and are composed with `cn()` over the shadcn
 * recipe by the canonical Button. Each string must fully override the shadcn
 * `default` size it lands on top of (`h-9 px-4 py-2 has-[>svg]:px-3`).
 */
export const stockButtonSizes = {
    /**
     * A link inside running text ("Reads List price, Discount", "Can't be
     * deleted while 5 items use it. See what uses it"). No box: zero height
     * and padding, baseline-aligned, and it inherits the surrounding font size
     * and line height so it sits in the sentence. Only meaningful with
     * `variant="link"`, which supplies the colour and hover underline; the
     * shadcn focus ring still applies.
     */
    inline: 'h-auto p-0 has-[>svg]:px-0 align-baseline text-[length:inherit] leading-[inherit] font-medium',
} as const;

export type StockButtonSize = keyof typeof stockButtonSizes;
