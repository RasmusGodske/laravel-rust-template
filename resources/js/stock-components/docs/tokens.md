---
type: reference
title: Design Tokens
description: The stock components' design tokens as a person reads them, colours, intents, type, spacing, radius and motion, with what each is for; the values themselves live in styles/tokens.css.
---

# Design Tokens

> The human-readable reference for the design language. The values live in
> [`styles/tokens.css`](../styles/tokens.css) (`@theme` / `@theme inline` / `:root`). There is no dark theme yet.
>
> Every value below is a deliberate choice, not a catalogue of what exists. New UI should use **only** what is listed here.

This document is opinionated by design. When in doubt, reach for the canonical token; if a
genuinely new need appears, add a token here first rather than reaching for a one-off utility.

---

## 1. Color

Color is expressed through **semantic tokens**, not raw palette utilities. Neutral chrome is the
**slate** scale (already ~99% true in the codebase). Use `bg-primary`, `text-body`,
`border-border`, `bg-success-subtle`, etc. — never `bg-slate-200` / `text-red-600` directly in new code.

### 1.1 Brand & surface

| Token (utility) | Resolves to | Use for |
|---|---|---|
| `bg-primary` / `text-primary` | brand blue `#4c3cb4` | Primary actions, active states, brand accents |
| `text-primary-foreground` | white | Text/icons on a primary surface |
| `bg-background` | white | App / page background |
| `bg-background-app` | `#F9FBFC` | App page-chrome (layout shells) |
| `bg-card` | white | Card / panel surface |
| `text-foreground` | slate-900 | Headings & emphasis text |
| `text-body` | slate-500 | **Default body text** |
| `text-body-strong` | slate-700 | Labels, strong body text |
| `text-muted-foreground` | slate-400 | Muted / secondary / placeholder / timestamps |
| `border-border` | slate-200 | Default border, divider, table-row separator |
| `border-border-strong` / `border-input` | slate-300 | Input outlines, interactive control edges |
| `ring-ring/50` | brand blue @ 50% | The **only** focus ring |

### 1.2 Status intents

Each intent has a **solid** pair (icons, solid buttons) and a **subtle** pair (pills, alert
surfaces). These power the `Badge` primitive. Six intents — no more.

| Intent | Solid | Subtle (pill) |
|---|---|---|
| `neutral` | — | `bg-neutral-subtle text-neutral-subtle-foreground` (slate-100 / slate-800) |
| `success` | `bg-success text-success-foreground` (green-600 / white) | `bg-success-subtle text-success-subtle-foreground` (green-100 / green-800) |
| `warning` | `bg-warning text-warning-foreground` (amber-500 / white) | `bg-warning-subtle text-warning-subtle-foreground` (amber-100 / amber-800) |
| `destructive` | `bg-destructive text-destructive-foreground` (red-600 / white) | `bg-destructive-subtle text-destructive-subtle-foreground` (red-100 / red-800) |
| `info` | `bg-info text-info-foreground` (brand blue / white) | `bg-info-subtle text-info-subtle-foreground` (blue-100 / blue-800) |
| `brand` | `bg-brand text-brand-foreground` (violet-800 / white) | `bg-brand-subtle text-brand-subtle-foreground` (violet-100 / violet-800) |

**Decisions baked in:** warning = **amber** (yellow + orange fold in). `info` is its own token
(aliases brand blue) so a future primary rebrand won't silently move info badges.
`--destructive-foreground` is **white** (the prior value was the same red as the surface — invisible text).

### 1.3 Dropped (do not use in new code)

`gray-*` (dead), `emerald-*`→success, `rose-*`/`pink-*`→destructive, `teal-*`/`sky-*`/`cyan-*`→info or charts,
`orange-*`/`yellow-*`→warning, `violet-*`/`purple-*`→brand intent, stray `stone-*`→slate.
Raw `text-red-600` / `bg-slate-*` → use the semantic token. `indigo` remains a secondary brand
**accent** (`--color-indigo`), not a status intent.

---

## 2. Typography

**One family, one body size, three weights, a 3-step heading scale.** Font: **Nunito Sans**.

| Role | Classes | Notes |
|---|---|---|
| Body (default) | `text-sm` | The documented default size |
| Meta / label | `text-xs` | Timestamps, table meta, helper text |
| Mini-label | `text-xs font-medium uppercase tracking-wide` | The one uppercase label treatment |
| h1 / page title | `text-2xl font-bold leading-tight` | |
| h2 / section | `text-lg font-semibold` | |
| h3 / card title & form label | `text-sm font-medium` | Dense title/label tier |
| Display (rare) | `text-3xl font-bold` | Marketing / empty-state hero only |

**Weights — three only:** `font-medium` (default emphasis), `font-semibold` (headings), `font-bold` (h1 / strong).

**Dropped:** `font-light` / `font-normal` / `font-extrabold` / `font-black`; `text-base` (fold to `text-sm`/`text-lg`);
`text-4xl`+; stray `tracking-*` and one-off `leading-*` (keep `leading-tight` on headings only).

---

## 3. Spacing & Layout

Even-step scale on **2 / 4 / 6**; `3` survives **only** as a control/row density token.

| Token | Classes | Role |
|---|---|---|
| Card padding (default) | `p-4` | The standard content box |
| Section / page panel | `p-6` | Roomier "spacious" tier (ContentBox) |
| Dense | `p-2` | Chips, icon buttons, list rows, popover items |
| Control / row | `px-3 py-3` | Table rows, inputs, control bars |
| Page gutter | `px-4 sm:px-6 lg:px-8` | The one responsive page-container formula |
| Inline gap | `gap-2` | Icon+label, button rows, badge clusters |
| Block gap | `gap-4` | Cards, grid cells, larger flex children |
| Stack rhythm | `space-y-4` / `space-y-6` | Form fields / between major sections |
| Page width | `max-w-7xl mx-auto` | Centered page shell |
| Form / modal width | `max-w-2xl` | Owned by the Modal `size` prop — not raw on dialog content |

**Rules:** `gap-*` on flex/grid parents; `space-y-*` only for prose/form stacks (migrate off `space-x-*`).
Dialog widths route through the Modal `size` prop. **Dropped:** `p-5`, `gap-3`, `gap-5`/`8`/`10`,
`space-y-3`, and the `max-w-*` zoo.

---

## 4. Radius, Border & Elevation

**Two radii + full.** `--radius` = `0.625rem` (10px).

| Token | Role |
|---|---|
| `rounded-md` | Compact controls: buttons, badges, inputs, inner elements |
| `rounded-lg` | Containers: cards, panels, modals, list rows |
| `rounded-full` | Pills, avatars, status dots, icon chips |
| `border` (1px) | The hairline border (color from `border-border` / `border-input`) |
| `shadow-sm` | Resting elevation: cards, panels, dropdowns |
| `shadow-lg` | Overlay elevation: modals, popovers, floating menus |

**Dropped:** bare `rounded`, `rounded-xl`/`2xl`/`3xl`, `border-2` rails (use one named accent
treatment), bare `shadow` / `shadow-md` (→ `shadow-sm`), `shadow-xl`+. `border-dashed` survives for
drop-zones only. shadcn `ui/card` is reskinned from `rounded-xl` → `rounded-lg` to match reality.

**Small square controls are the exception — `rounded-sm` (6px).** `rounded-md` is `--radius-md` =
**8px**, which on a `size-4` (16px) control is exactly half the side length → a full circle, so a
checkbox reads as a radio. `Checkbox` (and any small square control) uses **`rounded-sm`** to stay
visibly square. Rule of thumb: a control's corner radius must be well under **half its side length**.

---

## 5. Iconography & Motion

| Token | Value | Role |
|---|---|---|
| Icon library | `lucide-vue-next` | The one icon library |
| Icon (default) | `size-4` | Buttons, menu items, cells, fields |
| Icon (emphasis) | `size-5` | Section headers, prominent affordances |
| Icon (dense) | `size-3.5` | Inline with `text-xs`, badges |
| Avatar container | `size-8` / `size-10` | Avatar tiles — not a glyph size |
| Status dot | `size-2` / `size-2.5` | Dedicated dot — not the smallest icon |
| Transition | `transition-colors duration-200` | Default hover/focus |
| Fast transition | `duration-150` | Snappy interactions |
| Spinner | `animate-spin` | Canonical loading animation |
| Focus ring | `focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]` + `outline-none` | The only focus ring |

**Rules:** use `size-N` spelling (not `w-4 h-4`). Ban `transition-all` / bare `transition` —
name the specific property. Only `duration-200` (interactive) and `duration-150` (fast) survive.

---

## 6. Surfaces

Surfaces = `rounded-lg + shadow-sm + border-border` on `bg-card`, `text-sm` body, `size-4` icons, the token focus
ring. Which component to use for what is in each component's page (`<folder>/index.ppg`).

---

## Changelog

- **2026-06-04** — Initial canon. Neutral semantic tokens repointed to slate; added status intents
  (`success`/`warning`/`info`/`neutral`, solid + subtle); fixed `--destructive-foreground`; added
  `--body` / `--body-strong` / `--border-strong`. Decisions locked: warning = amber, 3 font weights,
  `p-4` default density, standard bordered input (no floating labels).
