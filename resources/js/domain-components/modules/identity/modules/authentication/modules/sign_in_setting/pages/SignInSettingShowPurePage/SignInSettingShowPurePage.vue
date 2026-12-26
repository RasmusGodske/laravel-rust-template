<!--
Purpose: Sign-in settings
Who: an admin of this service, setting up how people get in.
Job: decide which ways to sign in are on and how people get an account.
Reasons, in order:
  1. Switch the ways to sign in on or off, and see which of them the deployment has already fixed.
  2. Set how people get an account.
  3. See whether OpenID Connect is on (it is, when a provider is active) and go to its providers.
Not here: a method's own settings (their own pages), who is an admin (Users), a person's own passkeys and factors (their security page).
UX decisions: action-feedback.worked, action-feedback.failed
-->
<script setup lang="ts">
import { ChevronRight, KeyRound } from 'lucide-vue-next';
import { computed, reactive } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import { Label } from '@/stock-components/primitives/Label';
import { Select } from '@/stock-components/primitives/Select';
import { FormField } from '@/stock-components/patterns/FormField';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { LinkCard } from '@/stock-components/patterns/LinkCard';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInSettingShow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_setting/generated/translations';

type Row = IdentityAuthenticationSignInSettingShow['settings'][number];
type Values = { methods: string; sign_up: string };

const props = defineProps<
    IdentityAuthenticationSignInSettingShow & {
        errors: Partial<Record<keyof Values, string>>;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    save: [values: Partial<Values>];
}>();

const rowOf = (key: keyof Values): Row => props.settings.find((row) => row.key === key) as Row;
const byDeployment = (key: keyof Values): boolean => rowOf(key).source === 'deployment';

const values = reactive<Values>({ methods: rowOf('methods').value, sign_up: rowOf('sign_up').value });

const enabled = computed(() => values.methods.split(',').filter((method) => method !== '' && method !== 'none'));
const tickedMethods = computed(() => props.methods.filter((method) => method.ticked));
const ownRuleMethods = computed(() => props.methods.filter((method) => !method.ticked));
const toggleMethod = (method: string, on: boolean): void => {
    const rest = enabled.value.filter((name) => name !== method);
    // No method ticked is said as `none`: an empty value would be taken for "nothing sent".
    values.methods = (on ? [...rest, method] : rest).join(',') || 'none';
};

/** A method that is on by its own rule (not ticked) always shows, with whether it is on: its page is how to turn it on. */
const pagesOfMethodsWithOwnRule = computed(() =>
    ownRuleMethods.value.flatMap((method) =>
        method.page !== null
            ? [
                  {
                      key: method.key,
                      description: (method.on ? method.description_when_on : method.description_when_off) ?? '',
                      ...method.page,
                  },
              ]
            : [],
    ),
);

const signUpOptions = computed(() => [
    { value: 'invite_only', label: t('identity-authentication-sign-in-setting-sign-up-invite-only') },
    { value: 'open', label: t('identity-authentication-sign-in-setting-sign-up-open') },
    { value: 'both', label: t('identity-authentication-sign-in-setting-sign-up-both') },
]);

const deploymentNote = (key: keyof Values): string =>
    t('identity-authentication-sign-in-setting-set-by-the-deployment', { name: rowOf(key).environment_name });
const hintOf = (key: keyof Values, description: string): string =>
    byDeployment(key) ? deploymentNote(key) : description;
const methodsHint = computed(() => hintOf('methods', t('identity-authentication-sign-in-setting-methods-description')));
const signUpHint = computed(() => hintOf('sign_up', t('identity-authentication-sign-in-setting-sign-up-description')));

/** What is sent: only what the deployment leaves open. */
const save = (): void => {
    const sent: Partial<Values> = {};
    (Object.keys(values) as (keyof Values)[]).forEach((key) => {
        if (!byDeployment(key)) sent[key] = values[key];
    });
    emit('save', sent);
};
</script>

<template>
    <IndexFrame
        :title="t('identity-authentication-sign-in-setting-show-title')"
        :description="t('identity-authentication-sign-in-setting-show-description')"
    >
        <template #icon><KeyRound class="size-5" /></template>
        <p v-if="update_check.refusal !== null" class="text-sm text-muted-foreground">
            {{ update_check.refusal.message }}
        </p>
        <div v-else class="flex max-w-2xl flex-col gap-8">
            <form class="flex flex-col gap-5 rounded-lg border border-border bg-card p-6" @submit.prevent="save">
                <h2 class="text-base font-semibold">{{ t('identity-authentication-sign-in-setting-ways-title') }}</h2>

                <FormField
                    :label="t('identity-authentication-sign-in-setting-methods-label')"
                    :hint="methodsHint"
                    :error="errors.methods"
                >
                    <div class="flex flex-col gap-2">
                        <div v-for="method in tickedMethods" :key="method.key" class="flex flex-col gap-1">
                            <div class="flex items-center gap-2">
                                <Checkbox
                                    :id="`method-${method.key}`"
                                    :model-value="enabled.includes(method.key)"
                                    :disabled="byDeployment('methods')"
                                    @update:model-value="(on: boolean) => toggleMethod(method.key, on)"
                                />
                                <Label
                                    :for="`method-${method.key}`"
                                    :class="byDeployment('methods') ? 'opacity-60' : ''"
                                    >{{ method.label }}</Label
                                >
                            </div>
                            <p
                                v-if="enabled.includes(method.key) && method.why_not_working"
                                class="ps-6 text-sm text-muted-foreground"
                                :data-testid="`not-shown-${method.key}`"
                            >
                                {{
                                    t('identity-authentication-sign-in-setting-on-but-not-shown', {
                                        method: method.label,
                                        reason: method.why_not_working ?? '',
                                    })
                                }}
                            </p>
                        </div>
                    </div>
                </FormField>

                <FormField
                    :label="t('identity-authentication-sign-in-setting-sign-up-label')"
                    :hint="signUpHint"
                    :error="errors.sign_up"
                >
                    <Select
                        v-model="values.sign_up"
                        :options="signUpOptions"
                        :component-environment="componentEnvironment"
                        :disabled="byDeployment('sign_up')"
                    />
                </FormField>

                <div>
                    <Button type="submit" :loading="processing">{{
                        t('identity-authentication-sign-in-setting-save')
                    }}</Button>
                </div>
            </form>

            <div v-if="pagesOfMethodsWithOwnRule.length > 0" class="@container">
                <div class="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
                    <LinkCard
                        v-for="page in pagesOfMethodsWithOwnRule"
                        :key="page.key"
                        :compact="componentEnvironment.width < 640"
                        :href="page.href"
                        :icon="ChevronRight"
                        :title="page.label"
                        :description="page.description"
                    />
                </div>
            </div>
        </div>
    </IndexFrame>
</template>
