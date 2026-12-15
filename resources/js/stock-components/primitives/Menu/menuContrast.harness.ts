import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Built for R1.1's contrast test: Vitest runs with `css: false` (see
 * vitest.config.ts), so there is no Tailwind pipeline in a component test and
 * no way to read a REAL computed color off a mounted DOM node. Instead this
 * reads the actual `oklch(...)` triples straight out of tokens.css — the
 * single source of truth — and computes real WCAG contrast from them, rather
 * than asserting a class name (which the original buggy code also had one of;
 * see menuStyles.ts's R1.1 docblock).
 *
 * Standard OKLab <-> linear-sRGB conversion (Björn Ottosson's reference
 * matrices) + the WCAG 2.x relative-luminance / contrast-ratio formulas.
 * Validated in Menu.test.ts against two independently-known reference points:
 * white-vs-black gives exactly 21.00 (WCAG's defined maximum), and
 * re-deriving the documented "invisible Delete" bug (`--destructive-foreground`
 * vs `--popover`, both `oklch(1 0 0)` in light mode) gives exactly 1.00.
 */
type Oklch = readonly [L: number, C: number, H: number];

function oklchToLinearSrgb([L, C, H]: Oklch): [number, number, number] {
    const hRad = (H * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;

    const l = l_ ** 3;
    const m = m_ ** 3;
    const s = s_ ** 3;

    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

    return [r, g, bl];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
    // WCAG's formula expects linearized (gamma-decoded) channels clamped to
    // [0,1] — exactly what the OKLab matrix above produces (colors slightly
    // outside sRGB gamut can overshoot before clamping).
    const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
    return 0.2126 * clamp(r) + 0.7152 * clamp(g) + 0.0722 * clamp(b);
}

/** WCAG contrast ratio (1-21) between two OKLCH colors. */
export function oklchContrastRatio(a: Oklch, b: Oklch): number {
    const l1 = relativeLuminance(oklchToLinearSrgb(a));
    const l2 = relativeLuminance(oklchToLinearSrgb(b));
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

const TOKENS_CSS_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '../../styles/tokens.css');

function extractBlock(css: string, selectorMarker: string): string {
    const start = css.indexOf(`${selectorMarker} {`);
    if (start === -1) {
        throw new Error(`tokens.css: could not find a "${selectorMarker} {" block`);
    }
    const braceStart = css.indexOf('{', start);
    const braceEnd = css.indexOf('}', braceStart);
    return css.slice(braceStart + 1, braceEnd);
}

function extractOklch(block: string, varName: string): Oklch {
    const match = block.match(new RegExp(`--${varName}:\\s*oklch\\(([^)]+)\\)`));
    if (!match) {
        throw new Error(`tokens.css: --${varName} not found as a literal oklch(...) value in this block`);
    }
    const [L, C, H] = match[1].trim().split(/\s+/).map(Number);
    return [L, C, H];
}

interface DestructiveContrastTokens {
    popover: Oklch;
    destructive: Oklch;
    destructiveForeground: Oklch;
}

/** Reads --popover / --destructive / --destructive-foreground straight from tokens.css (there is one theme, light). */
export function readDestructiveContrastTokens(): { light: DestructiveContrastTokens } {
    const css = readFileSync(TOKENS_CSS_PATH, 'utf8');
    const rootBlock = extractBlock(css, ':root');
    return {
        light: {
            popover: extractOklch(rootBlock, 'popover'),
            destructive: extractOklch(rootBlock, 'destructive'),
            destructiveForeground: extractOklch(rootBlock, 'destructive-foreground'),
        },
    };
}
