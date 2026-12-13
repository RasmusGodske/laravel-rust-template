<script setup lang="ts">
/**
 * Canonical FolderTabs primitive — folder/panel-style tab container.
 *
 * Supports v-model (modelValue) and defaultValue, orientation and activationMode.
 *
 * Composed exclusively from UI SDK parts and semantic tokens; no business
 * knowledge; no imports from Modules/.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { Tabs } from '@ui-sdk/vue/tabs';
import { cn } from '@/stock-components/lib/cn';

/** The page's handler for an opened tab; a prop holds a list of them when a parent merges its own listener in. */

const props = defineProps({
    /** The tab to open first, when the tabs are not bound with `v-model`. */
    defaultValue: { type: String, default: undefined },
    /** Which arrow keys move between tabs. */
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    /** `automatic` opens a tab as soon as an arrow key reaches it; `manual` waits for Enter or Space. */
    activationMode: { type: String as PropType<'automatic' | 'manual'>, default: 'automatic' },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

// Unbound, the tabs keep their own open tab, starting from `defaultValue`.
const model = defineModel<string | undefined>({ default: undefined });

const emit = defineEmits<{
    change: [value: string | undefined];
}>();

function openTab(value: string | null): void {
    model.value = value ?? undefined;
    emit('change', model.value);
}
</script>

<template>
    <Tabs
        :value="model"
        :defaultValue="defaultValue"
        :orientation="orientation"
        :activation="activationMode"
        :class="cn('flex flex-col', props.class)"
        @value-change="openTab"
    >
        <slot />
    </Tabs>
</template>
