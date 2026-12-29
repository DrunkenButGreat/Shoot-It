# Agent

- **Mandatory skills for every task**
  - Always use both Ponytail (`ponytail:ponytail`) and UI UX Pro Max (`ui-ux-pro-max`), even for tasks with no UI changes.
  - Read both `SKILL.md` files before starting work. Use Ponytail to keep the solution as small as possible while meeting all requirements. Use UI UX Pro Max to assess user impact and guide any interface changes.

- **Versioning**
  - Respect Semantic Versioning and update the `package.json` accordingly before each commit.
  - Maintain the `CHANGELOG.md` for every release version, documenting all notable changes (Added, Changed, Fixed, Removed).
  - The application version in the UI (Footer) is automatically pulled from `package.json`, so only update the version there.

- **Documentation**
  - Maintain new and updated documentation in German and English. Keep the two READMEs and corresponding guides in `docs/` and `docs/en/` in sync, with links between languages.
  - Maintain one shared `swagger.yml` with bilingual summaries and descriptions when API routes change.

- **DB Migration**
  - Always keep in mind to make it easy upgradeable and maintainable. So if sth changes there need to be a way to upgrade it without loosing data. So try to avoid any data loss or provide a upgrade script

- **Localization (i18n)**: Always use the localization system for UI text.
  - Text should be stored in `src/dictionaries/de.json` and `src/dictionaries/en.json`.
  - In Server Components, use `getLocale` and `getDictionary` from `@/lib/i18n`.
  - In Client Components, use the `useI18n` hook from `@/components/I18nProvider`.
  - Default language is German, but English translations should always be provided.
