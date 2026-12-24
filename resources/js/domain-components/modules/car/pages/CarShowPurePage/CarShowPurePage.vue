<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { CarShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarShow & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ edit: [id: string] }>();
</script>

<!--
UX decisions: page-actions-placement.main, unavailable-display.blocked-now, record-sections-display.little-to-show
-->
<template>
    <section class="@container flex flex-col gap-6">
        <PageHeader :title="car.name" :description="`${car.make}, ${car.model_year}`">
            <template #actions>
                <!-- A refusal about this car shows the control disabled, with the reason as its tooltip. -->
                <Button
                    :disabled="update_check.refusal !== null"
                    :title="update_check.refusal?.message"
                    @click="emit('edit', car.id)"
                    >{{ t('car-show-edit') }}</Button
                >
            </template>
        </PageHeader>
        <!-- On a phone a tooltip cannot be read, so the reason is also written under the page's name. -->
        <p v-if="update_check.refusal !== null" class="text-sm text-muted-foreground @md:hidden">
            {{ update_check.refusal.message }}
        </p>
        <dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted-foreground">{{ t('car-show-make') }}</dt>
            <dd class="text-foreground">{{ car.make }}</dd>
            <dt class="text-muted-foreground">{{ t('car-show-model-year') }}</dt>
            <dd class="text-foreground">{{ car.model_year }}</dd>
        </dl>
    </section>
</template>
