import { createInertiaApp, router } from '@inertiajs/vue3';
import type { DefineComponent } from 'vue';
import { createApp, h } from 'vue';
import '../css/app.css';
import ConnectedRoot from './connected-components/modules/web_shell/components/ConnectedRoot.vue';

// A page component `car/Index` is the connected page `connected-components/modules/car/Index.vue`; a nested module's
// page `identity/user/Profile` is `connected-components/modules/identity/modules/user/Profile.vue`.
const pages = import.meta.glob<DefineComponent>('./connected-components/modules/**/*.vue');

void createInertiaApp({
    resolve: (name) => {
        const segments = name.split('/');
        const file = segments.pop();
        const page = pages[`./connected-components/modules/${segments.join('/modules/')}/${file}.vue`];
        if (!page) throw new Error(`No connected page for the component ${name}`);
        return page();
    },
    setup({ el, App, props, plugin }) {
        createApp({
            render: () =>
                h(
                    ConnectedRoot,
                    { initialLocale: (props.initialPage.props as { language?: string }).language },
                    { default: () => h(App, props) },
                ),
        })
            .use(plugin)
            .mount(el);
    },
    progress: { color: '#2563eb' },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
