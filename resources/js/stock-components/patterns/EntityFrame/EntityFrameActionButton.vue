<script setup lang="ts">
/**
 * One header action: a LinkButton when the descriptor has an `href`, otherwise
 * a Button that calls `onClick`. Internal to EntityFrame, which renders the
 * primary (default variant) and the secondaries (outline) through it.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import type { ButtonVariants } from '@/stock-components/primitives/Button';
import { LinkButton } from '@/stock-components/patterns/LinkButton';
import type { EntityFrameAction } from './entityFrame.types';

const props = defineProps({
    action: { type: Object as PropType<EntityFrameAction>, required: true },
    variant: { type: String as PropType<ButtonVariants['variant']>, default: undefined },
});

// A host page's unlayered `a { color: inherit }` beats Tailwind's layered
// utilities, so a LinkButton would lose its text colour (dark text on the brand
// gradient). Important utilities win over unlayered normal rules, so anchors pin
// their own text colour. A Button is not an anchor and needs no guard.
const linkTextClass = computed(() => (props.variant === 'outline' ? 'text-foreground! hover:text-accent-foreground!' : 'text-primary-foreground!'));
</script>

<template>
    <LinkButton v-if="action.href !== undefined" :href="action.href" :variant="variant" :class="linkTextClass">{{ action.label }}</LinkButton>
    <Button v-else :variant="variant" :disabled="action.disabled" :loading="action.loading" @click="action.onClick?.()">
        {{ action.label }}
    </Button>
</template>
