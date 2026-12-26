# Language handoff

The maintainer approved A–D changes and checked merges on Dec 26. Base is 15a1f9f8028bb86c850a3a9715e299c2532121e1, including product PRs 36–38. A owns src/contracts/locales.ts, src/core/languages.ts and preference storage. B owns calls and voice, C owns intake and translation, D owns screens and dictionaries. Consume the existing items preference records from 001_expansion. Do not create parallel stores or providers.

Use normalizeLocale(unknown) to read a base ID or India tag. Unknown returns null. Use legacyTag(id) only for stored Lang values, localeTag(id) for HTML, and providerCode(id, operation) for the outbound API. Null means no wire code. Voice agents need a configured deployment. Chat uses prompts. Static capability(id, operation) does not grant runtime access. Direction defaults to RTL for Urdu, Kashmiri and Sindhi. Specify Deva when appropriate.

Example of getLocaleContext(session, overrides) output

    {"uiLocale":"ur","inputLocale":"auto","contactLocale":"or","replyLocale":"as"}

Optional TaskDraft.localizedEvidence example

    {"sourceId":"sample","originalText":"کل","originalLocale":"ur","translationState":"needs_review"}

Keep raw evidence immutable. A translated string cannot supply an exact original quote. Never default uncertain evidence to Hindi. AppState and CallStart may carry localeContext. Older clients omit it. DayMention and approval rules are unchanged. The C adapter implements TranslationRequest → TranslationResult. Route Indic pairs through English when direct translation is unavailable. A UI locale change alone must never trigger a billed request.
