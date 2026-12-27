/** What the password method registers for its part of the page. */
export type PasswordSignInPartData = { forgot_password: boolean };

/** Reads the data of the way, or nothing when it is not this shape. */
export function passwordSignInPartData(data: unknown): PasswordSignInPartData | null {
    if (typeof data !== 'object' || data === null) return null;
    const forgot = (data as Record<string, unknown>).forgot_password;
    return typeof forgot === 'boolean' ? { forgot_password: forgot } : null;
}
