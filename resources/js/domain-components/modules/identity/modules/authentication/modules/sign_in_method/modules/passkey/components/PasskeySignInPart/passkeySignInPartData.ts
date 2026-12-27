/** A passkey has nothing of its own to say beyond that it is on: its data is an empty object. */
export function passkeySignInPartData(data: unknown): Record<string, never> | null {
    return typeof data === 'object' && data !== null ? {} : null;
}
