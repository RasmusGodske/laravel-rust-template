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
        data-slot="message-footer"
        :as="as"
        :asChild="asChild"
        :class="
            cn(
                'flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end text-xs font-medium text-muted-foreground px-3.5 group-has-data-[variant=ghost]/message:px-0',
                props.class,
            )
        "
    >
        <slot />
    </Primitive>
</template>
