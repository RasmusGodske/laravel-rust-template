// The files of a new page, as text. Each is empty but valid: the page opens, says what it is for and has nothing else; every check and test of a page passes on it.

export function pieces(n, options = {}) {
    const da = options.da ?? n.title;
    const files = {};
    const key = (suffix) => `${n.keyPrefix}-${suffix}`;

    // ---- backend
    files[`${n.moduleDir}/handlers/web/${n.snake}.rs`] = `use laravel::inertia::Page;

use ${n.crateModule}::data_views::${n.dataViewType};
use crate::modules::identity::modules::actor::Actor;

/// ${n.title}: the page \`/app/${n.address}\`.
pub async fn ${n.snake}(actor: Actor) -> laravel::Result<Page> {
    Ok(${n.dataViewType}::new(&actor).view().render())
}
`;
    files[`${n.moduleDir}/data_views/${n.fileStem}_data_view.rs`] = `use ${n.crateModule}::views::${n.viewDataType};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// ${n.title}: it composes the page's view data from what the on-behalf services answer and decides nothing about who may see what. (It asks no service yet: when it does, rename \`_actor\` to \`actor\` and pass it to the on-behalf services.)
pub(in ${n.crateModule}) struct ${n.dataViewType}<'a> {
    _actor: &'a Actor,
}

impl<'a> ${n.dataViewType}<'a> {
    pub(in ${n.crateModule}) fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    pub(in ${n.crateModule}) fn view(&self) -> ${n.viewDataType} {
        ${n.viewDataType} {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "${key('title')}",
                &[],
            ))],
        }
    }
}
`;
    files[`${n.moduleDir}/views/${n.fileStem}_view_data.rs`] = `use laravel_rust_wayfinder::Page;

use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

#[derive(Page)]
#[page("${n.pageId}")]
pub(in ${n.crateModule}) struct ${n.viewDataType} {
    pub breadcrumbs: Vec<Breadcrumb>,
}
`;
    files[`src/routes/web/app/${n.snake}.rs`] = `//! ${n.title}: one page (mounted under \`/${n.address}\`).

use laravel::prelude::*;

use ${n.crateModule}::public::handlers::web;

pub fn routes(route: &mut Router) {
    route.get("/", web::${n.snake});
}
`;
    const ftl = (title, description, emptyTitle, emptyDescription) =>
        `${key('title')} = ${title}\n${key('description')} = ${description}\n${key('nothing-here-yet-title')} = ${emptyTitle}\n${key('nothing-here-yet-description')} = ${emptyDescription}\n`;
    const translations = {
        en: ftl(
            n.title,
            `What ${n.title.toLowerCase()} is for, in one line.`,
            'Nothing here yet',
            'Say what a person does here.',
        ),
        da: ftl(da, `Hvad ${da.toLowerCase()} er til, på én linje.`, 'Intet her endnu', 'Sig, hvad man gør her.'),
    };

    // ---- frontend
    const page = `${n.domainDir}/pages/${n.pascal}PurePage`;
    files[`${page}/${n.pascal}PurePage.vue`] = `<!--
Purpose: ${n.title}
Who: a signed-in person.
Job: say here what they come to do.
Reasons, in order:
  1. Say what to do here (write the reasons this page has, most important first).
Not here: what belongs to other pages.
States: nothing here yet (an empty place that says what it is and the next step).
UX decisions: empty-display.nothing-yet
-->
<script setup lang="ts">
import { Inbox, FileText } from 'lucide-vue-next';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { ${n.typeName} } from '../../generated/pages';

import { useTranslate } from '${n.importBase}/generated/translations';

const props = defineProps<${n.typeName} & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <IndexFrame :title="t('${key('title')}')" :description="t('${key('description')}')">
        <template #icon><FileText class="size-5" /></template>
        <EmptyState
            ux-decision="empty-display.nothing-yet"
            :icon="Inbox"
            :title="t('${key('nothing-here-yet-title')}')"
            :description="t('${key('nothing-here-yet-description')}')"
        />
    </IndexFrame>
</template>
`;
    files[`${page}/index.ts`] = `export { default as ${n.pascal}PurePage } from './${n.pascal}PurePage.vue';\n`;
    files[`${page}/${n.pascal}PurePage.fixtures.ts`] = `import type { ${n.typeName} } from '../../generated/pages';

export const ${n.pascal[0].toLowerCase()}${n.pascal.slice(1)}Fixture: ${n.typeName} = {
    breadcrumbs: [{ label: '${n.title}', href: null }],
};
`;
    files[`${page}/${n.pascal}PurePage.test.ts`] = `import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ${n.pascal}PurePage } from '.';
import { ${n.pascal[0].toLowerCase()}${n.pascal.slice(1)}Fixture } from './${n.pascal}PurePage.fixtures';

describe('${n.pascal}PurePage', () => {
    it('says its name once and what there is to do here', () => {
        render(${n.pascal}PurePage, { props: { ...${n.pascal[0].toLowerCase()}${n.pascal.slice(1)}Fixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('${n.title}');
        expect(screen.getByText('Nothing here yet')).toBeTruthy();
    });
});
`;
    files[`${n.connectedDir}/${n.pascal}.vue`] = `<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ${n.pascal}PurePage } from '${n.importBase}/pages/${n.pascal}PurePage';
import type { ${n.typeName} } from '${n.importBase}/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<${n.typeName}>();
// A page whose own header says its name: the top bar says nothing, and there is no trail above it.
defineOptions({
    layout: (props: ${n.typeName}) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: [], titleInBar: false },
    ],
});
</script>

<template>
    <${n.pascal}PurePage v-bind="props" :component-environment="environment" />
</template>
`;

    // ---- tests
    files[`${n.testsDir}/${n.snake}_page.rs`] =
        `//! ${n.title}: the page opens for a signed-in person and sends a visitor to sign in.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_${n.snake}_page_opens_for_a_signed_in_person_and_sends_a_visitor_to_sign_in(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;

    app.get("/app/${n.address}")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .component("${n.pageId}");
    app.get("/app/${n.address}").await.assert_redirect();
    Ok(())
}
`;
    const browser = `${n.testsDir}/browser/pages/${n.pascal}`;
    files[`${browser}/${n.pascal}Page.ts`] =
        `import { PageObject } from '${'../'.repeat(5 + (n.segments.length - 1) * 2)}browser/support/PageObject';

/** ${n.pageId}: ${n.title} (domain-components/modules/${n.segments.join('/modules/')}/pages/${n.pascal}PurePage). */
export class ${n.pascal}Page extends PageObject {
    readonly landmark = '${n.title}';
    readonly path = '/app/${n.address}';
}
`;
    files[`${browser}/smoke.spec.ts`] = `import { test } from '@playwright/test';
import { signInAsAdmin } from '${'../'.repeat(5 + (n.segments.length - 1) * 2)}browser/support/session';
import { ${n.pascal}Page } from './${n.pascal}Page';

test('the ${n.title.toLowerCase()} page loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const opened = await new ${n.pascal}Page(page).visit();
    await opened.assertNoJavaScriptErrors();
});
`;
    return { files, translations };
}
