# Integration handoff

Contract PR 39 merged at 5cc86d0. Session preferences, cache separation and usage PR 40 merged at 36d3256. Integrated against 5da2217 after product PRs 41 and 42. Task history uses saidBy for attribution and direction isolation for quotes. The workflow card widens a shared exhaustive Lang union together with every dictionary and provider guard that must compile against it.

This extends LANG01–10 and parts of VOICE01–05, LLM01, UX04 and EVAL03. The product owner keeps the companion ledger. Reuse 001_expansion items, usage and existing adapters. No migration or dependency additions. Old callers omit optional language metadata. Leave existing preferences intact during rollback. Reverting to code with a narrower Lang union requires guarding reads of new preference values first.

Known gaps include English copy on several screens, unreviewed translations, incomplete secondary scripts and regional date phrases, no full multilingual game or document evaluation, and missing live voice and production configuration proof. No real telephone calls or external messages are added.
