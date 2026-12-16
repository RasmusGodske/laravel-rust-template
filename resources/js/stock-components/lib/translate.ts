import { FluentBundle, FluentResource } from '@fluent/bundle';
import type { FluentVariable } from '@fluent/bundle';
import { inject } from 'vue';
import { ComponentEnvironmentKey } from './componentEnvironment';
import type { ComponentEnvironment } from './componentEnvironment';

/** What a message may use: text, or a number (which picks the plural form). */
export type TranslateArgs = Record<string, string | number>;

/** The text of a message in the person's language. Never throws: a message nobody has is shown as its key. */
export type Translate = (key: string, args?: TranslateArgs) => string;

/** The language messages fall back to when the person's language lacks one. */
export const SOURCE_LANGUAGE = 'en';

/** The languages that read from right to left. */
const RIGHT_TO_LEFT = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi', 'dv', 'ckb']);

/** The reading direction of a language tag (`ar`, `ar-EG`, `da-DK`). */
export function directionOf(locale: string): 'ltr' | 'rtl' {
    return RIGHT_TO_LEFT.has(locale.split('-')[0]?.toLowerCase() ?? '') ? 'rtl' : 'ltr';
}

/** The Fluent sources of every module, by language: `{ en: [source, source, ...], da: [...] }`. */
export type TranslationSources = Record<string, string[]>;

function bundleOf(language: string, sources: TranslationSources): FluentBundle | null {
    const files = sources[language];
    if (!files) return null;
    const bundle = new FluentBundle(language, { useIsolating: false });
    for (const source of files) bundle.addResource(new FluentResource(source), { allowOverrides: true });
    return bundle;
}

/**
 * The translate function for one language over the sources of every module. A message missing in the language comes from
 * English, and one missing everywhere is its key.
 */
export function createTranslator(locale: string, sources: TranslationSources): Translate {
    const base = locale.split('-')[0] ?? locale;
    const chain = [...new Set([locale, base, SOURCE_LANGUAGE])]
        .map((language) => bundleOf(language, sources))
        .filter((bundle): bundle is FluentBundle => bundle !== null);
    return (key, args) => {
        for (const bundle of chain) {
            const pattern = bundle.getMessage(key)?.value;
            if (pattern) return bundle.formatPattern(pattern, args as Record<string, FluentVariable> | undefined, []);
        }
        return key;
    };
}

/** A translate function that accepts only the keys of one package: the generated `translations.ts` of a module hands out its own. */
export type TypedTranslate<Key extends string> = (key: Key, args?: TranslateArgs) => string;

/**
 * The translate function of an environment given as a prop, typed by the keys of one module. A component reads the environment it
 * was given (`() => props.componentEnvironment`), so a fixture or a preview can speak any language.
 */
export function translatorOf<Key extends string>(environment: () => ComponentEnvironment): TypedTranslate<Key> {
    return (key, args) => environment().translate(key, args);
}

/**
 * For a component that is not handed the environment as a prop (a thin wrapper of the UI library): the nearest
 * `ComponentEnvironmentRoot`'s translate function, or, outside one, the English of `fallbackSources`.
 */
export function injectedTranslator<Key extends string>(fallbackSources: TranslationSources): TypedTranslate<Key> {
    const environment = inject(ComponentEnvironmentKey, null);
    const fallback = createTranslator(SOURCE_LANGUAGE, fallbackSources);
    return (key, args) => (environment ? environment.translate(key, args) : fallback(key, args));
}

/** The sources of every module's generated `translations.ts` (as `import.meta.glob` finds them), merged by language. */
export function collectSources(modules: Record<string, { translationSources: Record<string, string> }>): TranslationSources {
    const merged: TranslationSources = {};
    for (const { translationSources } of Object.values(modules))
        for (const [language, source] of Object.entries(translationSources)) (merged[language] ??= []).push(source);
    return merged;
}
