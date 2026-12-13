import { inject } from 'vue';
import { ComponentEnvironmentKey } from './componentEnvironment';

/**
 * The locale the components use for number and date formatting: the one the nearest `ComponentEnvironmentRoot` says
 * (`componentEnvironment.locale`), or English when there is none. A component never asks the browser for it.
 */
export function useDesignSystemLocale(): string {
    return inject(ComponentEnvironmentKey, null)?.locale ?? 'en';
}
