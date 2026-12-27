/** What the password method registers for its part of the sign-up page. */
export type PasswordSignUpPartData = { min_length: number };

/** Reads the data of the way, or nothing when it is not this shape. */
export function passwordSignUpPartData(data: unknown): PasswordSignUpPartData | null {
    if (typeof data !== 'object' || data === null) return null;
    const length = (data as Record<string, unknown>).min_length;
    return typeof length === 'number' ? { min_length: length } : null;
}
