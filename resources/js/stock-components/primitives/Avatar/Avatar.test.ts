import { describe, expect, it } from 'vitest';
import { deriveInitials } from './avatar.styles';
import { renderAvatarWithImage, renderAvatarWithInitials } from './Avatar.harness';

describe('deriveInitials', () => {
    it('derives first + last initial from a two-word name', () => {
        expect(deriveInitials('Jane Doe')).toBe('JD');
    });

    it('derives first + last initial from a three-word name', () => {
        expect(deriveInitials('John Michael Smith')).toBe('JS');
    });

    it('derives first two letters from a single-word name', () => {
        expect(deriveInitials('Admin')).toBe('AD');
    });

    it('upper-cases the result', () => {
        expect(deriveInitials('jane doe')).toBe('JD');
    });

    it('returns empty string for empty input', () => {
        expect(deriveInitials('')).toBe('');
    });

    it('returns empty string for whitespace-only input', () => {
        expect(deriveInitials('   ')).toBe('');
    });
});

describe('Avatar — with image', () => {
    it('renders an img with the provided src', () => {
        const h = renderAvatarWithImage({ src: 'https://example.com/photo.jpg', name: 'Jane Doe' });
        const img = h.img() as HTMLImageElement | null;
        expect(img).not.toBeNull();
        expect(img?.src).toBe('https://example.com/photo.jpg');
    });

    it('uses name as alt text by default', () => {
        const h = renderAvatarWithImage({ src: 'data:image/svg+xml,', name: 'Jane Doe' });
        expect(h.imgAlt()).toBe('Jane Doe');
    });

    it('uses explicit alt when provided', () => {
        const h = renderAvatarWithImage({ src: 'data:image/svg+xml,', name: 'Jane Doe', alt: 'Custom alt' });
        expect(h.imgAlt()).toBe('Custom alt');
    });
});

describe('Avatar — initials fallback', () => {
    it('renders a role="img" element with aria-label', () => {
        const h = renderAvatarWithInitials({ name: 'Jane Doe' });
        const el = h.initialsEl();
        expect(el).not.toBeNull();
        expect(h.initialsLabel()).toBe('Jane Doe');
    });

    it('displays derived initials', () => {
        const h = renderAvatarWithInitials({ name: 'Jane Doe' });
        expect(h.initialsText()).toBe('JD');
    });

    it('uses explicit initials prop when provided', () => {
        const h = renderAvatarWithInitials({ name: 'Jane Doe', initials: 'AB' });
        expect(h.initialsText()).toBe('AB');
    });

    it('uses alt prop as aria-label when provided', () => {
        const h = renderAvatarWithInitials({ name: 'Jane Doe', alt: 'Custom label' });
        expect(h.initialsLabel()).toBe('Custom label');
    });

    it('renders initials for each size without error', () => {
        const sizes = ['sm', 'md', 'lg'] as const;
        for (const size of sizes) {
            const h = renderAvatarWithInitials({ name: 'Test User', size });
            expect(h.initialsEl()).not.toBeNull();
        }
    });

    it('handles empty name gracefully', () => {
        const h = renderAvatarWithInitials({ name: '' });
        expect(h.initialsEl()).not.toBeNull();
        expect(h.initialsText()).toBe('');
    });
});

describe('Avatar — style passthrough', () => {
    // Regression guard: a caller-supplied `:style` (e.g. avatarColors(name))
    // must reach the element that actually paints bg-muted/text-muted-foreground,
    // or it's invisible — the inner span, not just the outer role="img" wrapper.
    // An arbitrary, non-design-token value keeps this a wiring check, not a
    // colour/appearance assertion.
    it('applies a caller-supplied style to the painted initials span', () => {
        const h = renderAvatarWithInitials({
            name: 'Jane Doe',
            style: { backgroundColor: 'rgb(1, 2, 3)' },
        });
        expect(h.initialsInnerEl()?.style.backgroundColor).toBe('rgb(1, 2, 3)');
    });
});
