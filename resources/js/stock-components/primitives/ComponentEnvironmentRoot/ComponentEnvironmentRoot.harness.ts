import { render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { createTranslator } from '@/stock-components/lib/translate';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import ComponentEnvironmentRoot from './ComponentEnvironmentRoot.vue';
import { settings } from './ComponentEnvironmentRoot.fixtures';
import type { ComponentEnvironmentSettings } from './ComponentEnvironmentRoot.fixtures';

/** Renders a root around a child that hands back the environment it was given. */
export function renderComponentEnvironmentRoot(changes: Partial<ComponentEnvironmentSettings> = {}) {
    let seen: ComponentEnvironment | null = null;
    const Probe = defineComponent({
        setup(_, { slots }) {
            seen = useComponentEnvironment();
            return () => h('div', { 'data-testid': 'probe' }, slots.default?.());
        },
    });
    const view = render(ComponentEnvironmentRoot, {
        props: { ...settings('Fixed clock', changes), translate: createTranslator('en', {}) },
        slots: { default: () => h(Probe) },
    });

    return {
        ...view,
        environment: () => seen as ComponentEnvironment,
        viewport: () => view.container.querySelector('[data-component-environment-viewport]') as HTMLElement,
    };
}
