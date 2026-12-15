import type { FactorKind } from './generated/pages';

/** What a person calls each kind of factor. */
export const factorKindLabels: Record<FactorKind, string> = {
    passkey: 'Passkey',
    authenticator_code: 'Authenticator app',
    email_code: 'Email code',
    email_link: 'Email link',
};

export const factorKindOrder: FactorKind[] = ['passkey', 'authenticator_code', 'email_code', 'email_link'];

/** The SVG the server drew, as an image address: shown through `<img>`, never as markup. */
export function svgDataUri(svg: string): string {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
