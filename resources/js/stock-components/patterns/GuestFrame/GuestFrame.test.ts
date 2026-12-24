import { describe, expect, it } from 'vitest';
import { guestFrameHeader } from './GuestFrame.fixtures';
import { renderGuestFrame } from './GuestFrame.harness';

describe('GuestFrame', () => {
    it('names the page once, as the h1, with the line that says what it is', () => {
        const f = renderGuestFrame(guestFrameHeader.title, { description: guestFrameHeader.description });
        expect(f.heading().textContent).toBe('Sign in');
        expect(f.container.querySelectorAll('h1')).toHaveLength(1);
        expect(f.hasText(guestFrameHeader.description)).toBe(true);
    });

    it('holds the body', () => {
        expect(renderGuestFrame('Sign in', { body: 'A form' }).hasText('A form')).toBe(true);
    });
});
