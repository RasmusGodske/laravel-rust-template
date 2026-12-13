<script setup lang="ts">
/**
 * ShellLink — a link of a shell (a breadcrumb, the phone's back arrow, a tab of its bar): the
 * UI SDK's button drawn as the link it always was (its #render slot), so a press is a click, which
 * the host's own link follows. Internal to the shells; nothing here is a canonical of its own.
 *
 * Attributes (class, aria-label, data-testid) land on the link.
 */
import type { PropType } from 'vue';
import { mergeProps } from 'vue';
import { runPageClickHandlers } from '@/stock-components/lib/pageClickHandlers';
import { useDesignSystemLink } from '@/stock-components/lib/link';
import { Button as SdkButton } from '@ui-sdk/vue/button';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    href: { type: String, required: true },
    /** The page's click handler (`@click`, `@click.stop`): run before the host's link follows the click. */
    onClick: {
        type: [Function, Array] as PropType<((event: MouseEvent) => unknown) | ((event: MouseEvent) => unknown)[]>,
        default: undefined,
    },
});

const LinkComponent = useDesignSystemLink();

const runPageHandlers = (event: MouseEvent): void => runPageClickHandlers(props.onClick, event);
</script>

<template>
    <SdkButton>
        <template #render="{ props: sdkProps }">
            <component
                :is="LinkComponent"
                v-bind="mergeProps(sdkProps, $attrs, { onClickCapture: runPageHandlers })"
                :href="href"
                :data-slot="undefined"
            >
                <slot />
            </component>
        </template>
    </SdkButton>
</template>
