/**
 * Label styling contract — our own class strings, framework-neutral.
 *
 */

/** The <label> frame: a flex row pairing the text with the optional marker. */
export const labelBase = 'flex items-center gap-2 text-sm font-medium text-body-strong';

/**
 * The required-asterisk marker (aria-hidden — the requirement is conveyed via the
 * control). Rendered as CSS generated content (`after:content-['*']`), not a DOM text
 * node: a literal "*" child would join the label's `textContent` ("Name*"), silently
 * breaking any text-based lookup (`getByText('Name', exact)`, Pest's `fill('Name', …)`)
 * for every required field. Generated content never joins `textContent`.
 */
export const labelRequiredMarker = "text-destructive after:content-['*']";
