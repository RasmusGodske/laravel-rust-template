<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { factorKindLabels } from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type { IdentityAuthenticationFactorPersonFactors } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';

defineProps<IdentityAuthenticationFactorPersonFactors & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{
    retire: [factorId: string];
    resetAll: [];
}>();
</script>

<template>
    <section class="flex flex-col gap-8">
        <PageHeader
            title="Two-factor"
            description="The ways this person proves it is them. Retiring one signs them out everywhere and tells them by email."
        />
        <p v-if="reset_check.refusal" class="text-sm text-muted-foreground">{{ reset_check.refusal.message }}</p>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Factors</h2>
            <ul v-if="factors.length > 0" class="divide-y divide-border rounded-lg border border-border bg-card">
                <li
                    v-for="factor in factors"
                    :key="factor.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                >
                    <span class="text-sm text-foreground">
                        {{ factorKindLabels[factor.kind] }}, {{ factor.name }}, added {{ factor.added_at }}, last used
                        {{ factor.last_used_at ?? 'never' }}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        :disabled="reset_check.refusal !== null"
                        :title="reset_check.refusal?.message"
                        @click="emit('retire', factor.id)"
                        >Retire</Button
                    >
                </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">They have no factors set up.</p>
            <div>
                <Button
                    variant="destructive"
                    :disabled="reset_check.refusal !== null || factors.length === 0"
                    :title="reset_check.refusal?.message"
                    @click="emit('resetAll')"
                    >Reset all two-factor</Button
                >
            </div>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">Recent security activity</h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="(row, index) in activity" :key="index" class="px-4 py-3 text-sm text-foreground">
                    {{ row.at }}: {{ row.what }} ({{ row.kind }}){{ row.by_someone_else ? ', by someone else' : '' }}
                </li>
            </ul>
        </div>
    </section>
</template>
