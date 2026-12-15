import { describe, expect, it } from 'vitest';
import { renderLabel } from './Label.harness';

describe('Label', () => {
    it('renders its slot content as the label text', () => {
        expect(renderLabel({}, 'Email address').text()).toContain('Email address');
    });

    it('forwards `for` onto the <label> so it can pair with a control', () => {
        expect(renderLabel({ for: 'email-input' }).htmlFor()).toBe('email-input');
    });

    it('renders no required marker by default', () => {
        expect(renderLabel().requiredMarker()).toBeNull();
    });

    it('renders the required marker as decorative (aria-hidden), not as accessible text', () => {
        const marker = renderLabel({ required: true }).requiredMarker();

        // The asterisk must exist visually but be hidden from assistive tech — the
        // requirement is conveyed by the control's aria-required, not this glyph.
        expect(marker).not.toBeNull();
        expect(marker?.getAttribute('aria-hidden')).toBe('true');
    });

    it("keeps the required marker out of the label's textContent", () => {
        // Regression: the asterisk used to be a literal "*" text-node child, so a
        // required label's textContent was "Name*" instead of "Name" — silently
        // breaking any exact text-based lookup (Pest's `fill('Name', …)` resolves
        // through Playwright's getByText(text, exact) when no id/name attribute
        // matches, which is the common case for a FormField-generated input id).
        // The marker must be CSS-generated content, never a DOM text node.
        const utils = renderLabel({ required: true }, 'Name');
        expect(utils.text()).toBe('Name');
    });
});
