<!--
Purpose: Two-factor of a person
Who: an admin of this service, helping a person who has lost their way in.
Job: see a person's second factors and retire one or all.
Reasons, in order:
  1. See which factors the person has and when each was used.
  2. Retire one, or all, so they can set up again.
Not here: setting a factor up (only the person does that, on their own page).
-->
<script setup lang="ts">
import { computed } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { KeyRound } from 'lucide-vue-next';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { formatWhen } from '@/stock-components/lib/formatWhen';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { factorKindLabels as factorKindLabelsOf } from '@/domain-components/modules/identity/modules/authentication/modules/factor/factorLabels';
import type { IdentityAuthenticationFactorPersonFactors } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/translations';

const props = defineProps<IdentityAuthenticationFactorPersonFactors & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);
const kindLabels = computed(() => factorKindLabelsOf(() => props.componentEnvironment));

const emit = defineEmits<{
    retire: [factorId: string];
    resetAll: [];
}>();
</script>

<template>
    <IndexFrame
        :title="t('identity-authentication-factor-person-factors-two-factor')"
        :description="t('identity-authentication-factor-person-factors-the-ways-this-person-proves')"
    >
        <template #icon><KeyRound class="size-5" /></template>
        <p v-if="reset_check.refusal" class="text-sm text-muted-foreground">{{ reset_check.refusal.message }}</p>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-factor-person-factors-factors') }}
            </h2>
            <ul v-if="factors.length > 0" class="divide-y divide-border rounded-lg border border-border bg-card">
                <li
                    v-for="factor in factors"
                    :key="factor.id"
                    class="flex items-center justify-between gap-4 px-4 py-3"
                >
                    <span class="text-sm text-foreground">
                        {{
                            t('identity-authentication-factor-person-factors-line', {
                                kind: kindLabels[factor.kind],
                                name: factor.name,
                                added: formatWhen(factor.added_at, componentEnvironment),
                                lastUsed:
                                    (factor.last_used_at
                                        ? formatWhen(factor.last_used_at, componentEnvironment)
                                        : null) ?? t('identity-authentication-factor-person-factors-never'),
                            })
                        }}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        :disabled="reset_check.refusal !== null"
                        :title="reset_check.refusal?.message"
                        @click="emit('retire', factor.id)"
                        >{{ t('identity-authentication-factor-person-factors-retire') }}</Button
                    >
                </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">
                {{ t('identity-authentication-factor-person-factors-they-have-no-factors-set') }}
            </p>
            <div>
                <Button
                    variant="destructive"
                    :disabled="reset_check.refusal !== null || factors.length === 0"
                    :title="reset_check.refusal?.message"
                    @click="emit('resetAll')"
                    >{{ t('identity-authentication-factor-person-factors-reset-all-two-factor') }}</Button
                >
            </div>
        </div>
        <div class="flex flex-col gap-3">
            <h2 class="text-lg font-semibold text-foreground">
                {{ t('identity-authentication-factor-person-factors-recent-security-activity') }}
            </h2>
            <ul class="divide-y divide-border rounded-lg border border-border bg-card">
                <li v-for="(row, index) in activity" :key="index" class="px-4 py-3 text-sm text-foreground">
                    {{
                        t(
                            row.by_someone_else
                                ? 'identity-authentication-factor-person-factors-activity-by-other'
                                : 'identity-authentication-factor-person-factors-activity',
                            { at: formatWhen(row.at, componentEnvironment), what: row.what, kind: row.kind },
                        )
                    }}
                </li>
            </ul>
        </div>
    </IndexFrame>
</template>
