import type {
    SignInPart,
    SignInParts,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';

/**
 * The part of the sign-in page of each method, found in the method's own folder (`modules/<method>/signInPart.ts`) and keyed by what it says its key is. Nothing
 * here names a method: deleting a method's folder removes its part. Two parts with one key is an error at once, never one silently winning.
 */
export function collectSignInParts(modules: Record<string, { default: SignInPart }>): SignInParts {
    const parts: SignInParts = {};
    for (const [path, module] of Object.entries(modules)) {
        const part = module.default;
        if (part.key in parts) throw new Error(`Two sign-in parts have the key "${part.key}": ${path}`);
        parts[part.key] = part;
    }
    return parts;
}

export const signInParts: SignInParts = collectSignInParts(
    import.meta.glob<{ default: SignInPart }>('./modules/*/signInPart.ts', { eager: true }),
);

/** The part of the sign-up page of each method, found in the method's own folder (`modules/<method>/signUpPart.ts`). */
export const signUpParts: SignInParts = collectSignInParts(
    import.meta.glob<{ default: SignInPart }>('./modules/*/signUpPart.ts', { eager: true }),
);
