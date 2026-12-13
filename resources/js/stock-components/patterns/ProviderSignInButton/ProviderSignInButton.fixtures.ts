/**
 * ProviderSignInButton's fixtures: the two providers it offers, as plain data, which the page's artboards and the tests render.
 */
export interface ProviderSignInButtonStoryArgs {
    provider: 'google' | 'microsoft';
    href: string;
}

interface ProviderSignInButtonStory {
    name: string;
    args: ProviderSignInButtonStoryArgs;
}

export const providerSignInButtonStories: ProviderSignInButtonStory[] = [
    { name: 'Google', args: { provider: 'google', href: '/auth/google' } },
    { name: 'Microsoft', args: { provider: 'microsoft', href: '/auth/microsoft' } },
];
