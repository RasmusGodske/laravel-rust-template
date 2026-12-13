<script lang="ts" setup>
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Primitive } from 'reka-ui';
import { cn } from '@/stock-components/lib/cn';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}
const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <Primitive
        data-slot="message-avatar"
        :as="as"
        :asChild="asChild"
        :class="
            cn(
                'flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted min-w-8 group-has-data-[slot=message-footer]/message:-translate-y-8',
                props.class,
            )
        "
    >
        <slot />
    </Primitive>
</template>
