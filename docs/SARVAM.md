# Sarvam facts

Checked on Dec 25, 2026 against Sarvam's docs and the source of `@sarvam/voice-agents-sdk` 0.0.42. If something behaves differently, fix this file in your PR.

## Voice Agents (lane B)

- Install `@sarvam/voice-agents-sdk` and import from `@sarvam/voice-agents-sdk/browser`. Pin version `0.0.42`.
- The SDK asks for an npm package called `node`, which would put a second Node inside the project, and for `speaker`, which has a known security issue. The browser version uses neither, so `overrides` in `package.json` blocks both. Leave that in place.
- Start with `new ConversationAgent({ apiKey: "", baseUrl: "/api/sarvam/", config, audioInterface: new BrowserAudioInterface() })`, then `await agent.start()` and `await agent.waitForConnect(10)`. Call it from a click.
- **`baseUrl` must end with `/`**, because the SDK joins the path directly.
- Required config: `org_id`, `workspace_id`, `app_id`, `user_identifier`, `user_identifier_type: "custom"`, `interaction_type: InteractionType.CALL`, `input_sample_rate: 16000`, `output_sample_rate: 16000`. Set `version` to pin a committed agent version.
- Memory goes in `config.agent_variables`, a plain key-value object. The browser sends it over the WebSocket, so a visitor can read and change it. Never put secrets there.
- `transcriptCallback` gives both sides live, with `role` (`Role.USER` or `Role.BOT`) and `content`.
- `agent.getInteractionId()` works once connected.
- There is no reconnect. After a drop, call `stop()` and create a new agent.

**The one request our server must forward:**

```
GET https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{app}/url?interaction_type=…&version=…
X-API-Key: <voice key>
→ { "url": "<signed WebSocket URL>", "reference_id": "…" }
```

**Recordings:** `GET https://apps.sarvam.ai/api/analytics/v1/{org}/{workspace}/{app}/recordings/{interaction_id}` with `X-API-Key`. It returns a WAV, or 404 if there isn't one. The ID contains a slash.

> **Split the channels first.** The user is on the left and the agent on the right, but Saaras merges stereo into mono. Send only the left channel, or the agent's words will be saved as the contact's promise.

**API tools** run on Sarvam's servers, so they need our live URL and can't reach `localhost`.

## Speech to text: Saaras (lane C)

- `POST https://api.sarvam.ai/speech-to-text`, multipart, header `api-subscription-key`.
- Use `model=saaras:v4`, `language_code=unknown` or `hi-IN`, and `timestamp_granularity=word`. The words come back as `words: [{ text, start, end }]`.
- `mode` can be `transcribe`, `translit`, `codemix`, `verbatim` or `translate`. Try `translit` first, since we want Roman script.
- **30 seconds at most per request.** Longer audio must be split.
- OGG, OPUS, WebM, MP3, M4A and WAV are accepted.
- ₹0.49 a minute. 150 requests a minute.

## Reply types: Prism (lane C)

- `POST https://api.sarvam.ai/v2/systemone`, header `api-subscription-key`, `model: "sarvam-prism"`.
- Each question allows only `type`, `instructions` and `criteria`. Any other key returns a 422 error.
- Read `answers.reply_type.choice` and `answers.reply_type.probabilities[choice]`.
- **Use `probabilities`, not `confidence`.** `confidence` is rescaled, so our 0.75 threshold would mean something else.
- ₹4 per million input tokens. 120 requests a minute.

## Chat: Sarvam 105B (lanes B and C)

- `POST https://api.sarvam.ai/v2/chat/completions`, header `api-subscription-key`.
- `sarvam-105b` for pulling out details. `sarvam-105b-conversations` for the text chat.
- Input ₹10 and output ₹25 per million tokens. 60 requests a minute.
- Always check the reply with Zod, and retry once if it doesn't fit.

## Spoken update: Bulbul (optional)

- `bulbul:v4-flash`, ₹2 per 1,000 characters.

## Still unknown: test in Phase 0

| Question | Lane | If the answer is no |
|---|---|---|
| Are browser calls recorded? | B | Use the live transcript. Drop proof clips |
| Do hackathon credits pay for Voice Agents? | B | Ask on Discord today. Use typed chat until it's fixed |
| Does the normal API key work for Voice Agents? | B | Create one in the Voice Agents settings, under API Key |
| Does `sarvam-105b` support `response_format` with a JSON schema on v2? | C | Ask for JSON in the prompt and check it with Zod |
