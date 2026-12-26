/** What the OpenID Connect method registers for its part of the page: a button for each provider. */
export type OidcSignInPartData = { buttons: Array<{ label: string; href: string }> };

/** Reads the data of the way, or nothing when it is not this shape. */
export function oidcSignInPartData(data: unknown): OidcSignInPartData | null {
    if (typeof data !== 'object' || data === null) return null;
    const buttons = (data as Record<string, unknown>).buttons;
    if (!Array.isArray(buttons)) return null;
    const read = buttons.map((button) =>
        typeof button?.label === 'string' && typeof button?.href === 'string'
            ? { label: button.label, href: button.href }
            : null,
    );
    return read.every((button) => button !== null) ? { buttons: read as OidcSignInPartData['buttons'] } : null;
}
