import type { SharedData } from '@/domain-components/modules/web_shell/generated/pages';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedData;
    }
}
