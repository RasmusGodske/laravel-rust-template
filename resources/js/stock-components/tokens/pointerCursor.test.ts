import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The pointer is one base rule in the design system's stylesheet, so no component has to remember a class for it.
const tokens = readFileSync(resolve(__dirname, '../styles/tokens.css'), 'utf8');

describe('the pointer cursor', () => {
    it('is set for every button, link and [role=button] that can be pressed', () => {
        expect(tokens).toMatch(/button:not\(:disabled\),\s*\[role="button"\]:not\(\[aria-disabled="true"\]\),\s*a\[href\]\s*\{\s*cursor: pointer;/);
    });

    it('is not-allowed for a disabled button or [role=button]', () => {
        expect(tokens).toMatch(/button:disabled,\s*\[role="button"\]\[aria-disabled="true"\]\s*\{\s*cursor: not-allowed;/);
    });

    it('lives in the base layer, so a utility class can still override it', () => {
        expect(tokens.slice(tokens.lastIndexOf('@layer base'))).toContain('cursor: pointer');
    });
});
