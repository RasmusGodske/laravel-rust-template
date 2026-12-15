import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from './generated/translations';
import type { FactorKind } from './generated/pages';

/** What a person calls each kind of factor, in the language of the environment. */
export function factorKindLabels(environment: () => ComponentEnvironment): Record<FactorKind, string> {
    const t = useTranslate(environment);
    return {
        passkey: t('identity-authentication-factor-kind-passkey'),
        authenticator_code: t('identity-authentication-factor-kind-authenticator-code'),
        email_code: t('identity-authentication-factor-kind-email-code'),
        email_link: t('identity-authentication-factor-kind-email-link'),
    };
}

export const factorKindOrder: FactorKind[] = ['passkey', 'authenticator_code', 'email_code', 'email_link'];

/** The SVG the server drew, as an image address: shown through `<img>`, never as markup. */
export function svgDataUri(svg: string): string {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
