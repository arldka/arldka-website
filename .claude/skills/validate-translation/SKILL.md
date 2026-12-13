---
name: validate-translation
description: Compare the English and Simplified Chinese (zh-CN) versions of this website, flag differences in information or meaning, and suggest fixes for awkward Chinese. Use when the user asks to check, validate, review or compare translations, "EN vs Chinese", "zh-CN", or after editing content in only one language. Optional argument selects the scope - `all` (default), `ui`, `data`, `pages`, or `blog` / `blog/<slug>`.
---

# validate-translation

Check that the English and zh-CN versions of the site say the same thing, and that the Chinese reads naturally. The skill produces a report first and edits files only for the fixes the user approves.

Scope comes from the skill argument. Default to `all`.

## Translated surfaces

| Scope | English | zh-CN |
|---|---|---|
| `ui` | `ui.en` in `src/i18n/ui.ts` | `ui["zh-CN"]` in the same file |
| `data` | `src/data/projects.ts`, `experience.ts`, `certifications.ts` | the `"zh-CN"` side of each `{ en, "zh-CN" }` field |
| `blog` | `src/content/blog/en/<slug>.mdx` | `src/content/blog/zh-CN/<slug>.mdx` |
| `pages` | strings inside `src/pages/[lang]/*.astro`, `src/components/*.astro`, `src/layouts/Layout.astro` | the zh-CN branches (grep for `zh-CN` and `lang ===`) |

## Steps

1. **Inventory (main session, cheap).**
   - Glob both blog folders. Any slug present in only one locale is a `MISSING` finding. Don't send it to a subagent. A draft post (`draft: true`) with no translation is low severity.
   - Compare the key sets of `ui.en` and `ui["zh-CN"]`. Keys on one side only are `MISSING` findings.
   - Check that every data entry has both `en` and `"zh-CN"`, and that `description` arrays have the same length in both languages.

2. **Fan out.** Spawn `translation-reviewer` subagents **in parallel, in one message**:
   - one per blog slug that exists in both locales
   - one for `ui.ts`
   - one for the three `src/data/*.ts` files
   - one for the inline strings in pages, components and layout

   Tell each one exactly which files or keys make up its unit. Run only the units the scope covers.

3. **Merge into one report.** Combine the inventory findings and the subagent tables. Group by file, sort by severity (high, then med, then low), and number every finding globally so the user can refer to `#7`. Keep the table columns `# | Location | Category | Severity | EN | Current zh | Suggested zh | Note`. Open with a one-paragraph summary: the counts per severity and which files are clean. Don't invent findings the subagents didn't return, and don't drop any.

4. **Ask what to apply.** Use AskUserQuestion:
   - one multi-select question over the groups: all `FORMAT` / `FLUENCY` / `TERMINOLOGY` fixes, all `high` findings, or "I'll pick by number"
   - every `MISMATCH` needs its own explicit choice: fix zh, fix en, or skip. Which side is right is the user's call, so never assume English wins.
   - `MISSING` translations are not auto-written. Offer to draft them as a separate step.

5. **Apply approved fixes only**, with Edit, in the main session.
   - Don't touch code blocks, frontmatter keys, import lines or identifiers.
   - Keep MDX and TypeScript syntax valid, and keep the site's conventions: a space between Latin and Chinese characters, full-width punctuation in Chinese prose, product names left in English.
   - Never edit a file the user didn't approve a fix for.

6. **Verify.** Run `bun run build` (this runs `astro check && astro build`). If it fails, report the error and stop. Don't paper over it. Then summarise what was changed, what was skipped, and what remains open.

## Rules
- Report only. Nothing is edited before the user answers step 4.
- Don't commit unless the user asks.
- Keep the report free of praise and filler. State each finding, its evidence and the proposed fix.
