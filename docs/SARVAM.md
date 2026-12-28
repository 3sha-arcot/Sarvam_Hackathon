# Sarvam facts

Checked on Dec 25, 2026 against Sarvam's docs and the source of `@sarvam/voice-agents-sdk` 0.0.42. If something behaves differently, fix this file in your PR.

## Voice Agents (lane B)

- Install `@sarvam/voice-agents-sdk` and import from `@sarvam/voice-agents-sdk/browser`. Pin version `0.0.42`.
- The SDK asks for an npm package called `node`, which would put a second Node inside the project, and for `speaker`, which has a known security issue. The browser version uses neither, so `overrides` in `package.json` blocks both. Leave that in place.
- `connect()` in `src/voice/connect.ts` starts a call. Call it from a click.
- `baseUrl` is `/api/sarvam/{callId}/`. It must end with `/`, because the SDK joins the path directly.
- The SDK uses the org, workspace and app IDs only to build that address. So the browser sends `_`, and our server fills in the real ones.
- The SDK asks for the microphone only **after** the paid call has started, so `connect()` asks first.
- Required config: `org_id`, `workspace_id`, `app_id`, `user_identifier`, `user_identifier_type: "custom"`, `interaction_type: InteractionType.CALL`, `input_sample_rate: 16000`, `output_sample_rate: 16000`. Set `version` to pin a committed agent version.
- Memory goes in `config.agent_variables`, a plain key-value object. The browser sends it over the WebSocket, so a visitor can read and change it. Never put secrets there.
- `transcriptCallback` gives both sides live, with `role` (`"user"` or `"bot"`) and `content`. It leaves out the greeting, and repeats lines when someone interrupts. Use it for the screen, not for deciding anything.
- The words come back in Devanagari ("परसों पक्का हो जाएगा।"), even though the script is in Roman letters.
- **Don't trust the SDK's `speaking` state.** The server sends silence after each sentence, which often cancels the change to `listening`. `src/voice/speaking.ts` uses the loudness instead.
- The SDK prints transcripts and the signed address to the browser console.
- `agent.getInteractionId()` works once connected.
- There is no reconnect. After a drop, call `stop()` and create a new agent.

**The one request our server must forward:**

```
GET https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{app}/url?interaction_type=…&version=…
X-API-Key: <voice key>
→ { "url": "<signed WebSocket URL>", "reference_id": "…" }
```

**Transcripts:** `GET https://apps.sarvam.ai/api/analytics/v1/{org}/{workspace}/{app}/transcripts/{interaction_id}` with `X-API-Key`. It is cleaner than the live one. **Use this one to decide what was promised**, because the browser can't change it. See `whatWasSaid` in `src/voice/said.ts`.

- **Right after hanging up it can be incomplete.** In one of our first four calls, none of the contact's lines were in it yet, so a real promise was lost. Read it again until it has as many of the contact's lines as the browser heard.
- For an ID it doesn't know, it returns 200 with no messages, not a 404.
- It doesn't say whose call it was. `GET …/interactions?start_datetime=…&end_datetime=…` does, in `user_identifier`, which is our call ID. But a new call takes a minute or two to show up there, so `finish` can't wait for it.

**Limits:** a pay-as-you-go account gets 4 calls at once and can start 20 a minute ([Sarvam's pricing page](https://docs.sarvam.ai/voice-agents/pricing), read on Dec 25). Past the limit, asking for an address gives a 429, and our visitor is offered typing. An address nobody uses seems to count too: after we asked for four at once, calls were refused until about 90 seconds later. So never ask for one just to test the settings.

**Recordings:** `GET https://apps.sarvam.ai/api/analytics/v1/{org}/{workspace}/{app}/recordings/{interaction_id}` with `X-API-Key`. It returns a WAV, or 404 if it isn't ready. The ID contains a slash. On 26 December one appeared after about 100 seconds. In earlier tests it wasn't there in the first minute, but it was there when we next looked, nine hours later. So never make the visitor wait for it.

> **Split the channels first.** The user is on the left and the agent on the right, but Saaras merges stereo into mono. Send only the left channel, or the agent's words will be saved as the contact's promise.

**API tools** run on Sarvam's servers, so they need our live URL and can't reach `localhost`.

## Speech to text: Saaras (lane C)

- `POST https://api.sarvam.ai/speech-to-text`, multipart, header `api-subscription-key`.
- Use `model=saaras:v4`, `language_code=unknown` or `hi-IN`, and `timestamp_granularity=word`. The words come back as `words: [{ text, start, end }]`.
- `mode` can be `transcribe`, `translit`, `codemix`, `verbatim` or `translate`. Try `translit` first, since we want Roman script.
- **30 seconds at most per request.** Longer audio must be split.
- OGG, OPUS, WebM, MP3, M4A and WAV are accepted.
- ₹0.49 a minute. 150 requests a minute.

## Voice copy (lane B)

- `POST https://api.sarvam.ai/voices/clone`, multipart, header `api-subscription-key`: `ref_audio`, `text`, `language_code`, `output_audio_codec`. The sound comes back as `audio_b64`.
- The clip can be **15 seconds at most**. A line can be 1,000 letters. ₹2 per 1,000 letters, 60 requests a minute.
- **Never use `/voices/create`.** It saves the voice.
- On 28 December, with a clip made by Bulbul: Hindi written in Devanagari came back word for word through Saaras, in about 1.8 seconds. The docs say Roman Hindi is refused; it was accepted for us, but one short line came out garbled.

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

## Everything else

Document AI, translation, embeddings, Dictate, Bulbul, dubbing and Managed Agents are in [enhancements/API_VERIFICATION.md](enhancements/API_VERIFICATION.md). That page also says which ones we have tried, and what surprised us.

## Lane B answers (Dec 25)

| Question | Answer |
|---|---|
| Are browser calls recorded? | Yes, with the contact on the left and the agent on the right |
| Do hackathon credits pay for Voice Agents? | Yes. Three calls and a little speech cost ₹10.74, and the balance fell from 1,100 to 1,089 |
| Does the normal API key work for Voice Agents? | No, it gives a 401. Use the key from the Voice Agents settings |

## Lane C notes (Dec 25, tried with a real key)

- **Prism makes every decision about a call:** the kind of reply, who it's stuck with, the day, the reminder and the line to quote. It's one request, and the answers barely change between runs.
- **Write each Prism option as the case where it applies.** Prism scores every option on its own. "The customer: they have not decided, told, approved…" is far surer than "The customer".
- `sarvam-105b` only writes short text: the reason, the blocker's name and the question for the customer.
- **Don't let `sarvam-105b` pick the day.** Even at temperature 0 the answer changed between runs, and "Thursday" once came back as today.
- It often leaves optional fields empty, or writes the word "null". Small forms with required fields work better, asked only when needed.
- `sarvam-105b` accepts `response_format` with a JSON schema on v2. Set `strict: true`. The answer is a JSON string in `message.content`.
- It thinks by default, and thinking uses up `max_tokens`. Send `reasoning_effort: null` to turn that off.
- The limit of 60 chat requests a minute is real. We hit it by running three checks at once and got a 429.
- Saaras `translit` turned a synthetic Hindi voice into clean Hinglish in under half a second, from WAV and M4A. A real phone and a real WhatsApp note haven't been tried.
- Saaras can return `null` for a word's `start` or `end` when it can't time it. In `translit` mode, spoken numbers stay as words.
- An empty credit balance gives a 402. Trying again won't help.
