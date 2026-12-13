<script setup lang="ts" generic="T extends string">
/**
 * The menu is the SDK's, not an absolutely positioned box: the SDK places it under the button and keeps it inside the
 * filter's popover (a nested popup), so it cannot trip the popover's click-outside dismissal, as the inline box it
 * replaces could not. The box's own `absolute left-0 right-0 top-...` placement and `z-10` are the SDK's work now, and
 * the menu is as wide as the button, as the box was.
 */
import { computed } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { DropdownMenu } from '@/stock-components/primitives/DropdownMenu';
import ScalarOperatorMenuItem from './ScalarOperatorMenuItem.vue';
import { scalarOpTrigger, scalarOpMenu, scalarOpItem, scalarOpItemActive } from './number-filter.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const props = defineProps<{
    componentEnvironment: ComponentEnvironment;
    /** The options to choose from: the value each stands for, and the text it shows. */
    options: ReadonlyArray<{ value: T; label: string }>;
    /** Test id of the button. */
    testid: string;
    /** Classes of the text on the button, when it differs from the options' own. */
    textClass?: string;
}>();

const modelValue = defineModel<T>({ required: true });

const emit = defineEmits<{
    change: [value: T];
}>();

function pickOption(value: T): unknown {
    modelValue.value = value;

    return emit('change', value);
}

const chosenLabel = computed(() => props.options.find(option => option.value === modelValue.value)?.label ?? '');

/** The scalar menu box without its inline placement (the SDK places the menu), as wide as the button. */
const panelClass = cn(
    scalarOpMenu
        .split(' ')
        .filter(token => !/^(absolute|left-0|right-0|top-|z-10$)/.test(token))
        .join(' '),
    'min-w-[var(--anchor-width)]',
);
</script>

<template>
    <DropdownMenu :componentEnvironment="componentEnvironment" :contentClass="panelClass">
        <template #trigger>
            <button type="button" :class="scalarOpTrigger" :data-testid="testid">
                <span :class="textClass">{{ chosenLabel }}</span>
                <ChevronDown class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
        </template>

        <ScalarOperatorMenuItem
            v-for="option in options"
            :key="option.value"
            :class="cn(scalarOpItem, 'data-[highlighted]:bg-muted', option.value === modelValue && scalarOpItemActive)"
            @select="pickOption(option.value)"
        >
            {{ option.label }}
        </ScalarOperatorMenuItem>
    </DropdownMenu>
</template>
