# The voice agent

`prompt.ts` is the one script. The voice agent and the text version both use it.

The agent itself lives in Sarvam's dashboard, in Jashandeep's workspace: **Voice Agents > Agents > Kal Pakka**.

## Changing the script
1. Edit `prompt.ts` and run `npm test`.
2. Paste the same words into the dashboard. A typed `{name}` is **not** a variable there: type `@name` and pick it from the list.
3. After changing the greeting, open **Translations** and press **Regenerate**. Otherwise the agent still says the old greeting in Hindi.
4. Version menu > **Commit agent**. Only committed versions can take calls.
5. Set `SARVAM_APP_VERSION` to the new number in `.env.local` and in Vercel.

## Dashboard settings

| Setting | Value | Why |
|---|---|---|
| Voice | Kavya, Conversational Voice | Sounds like a neighbour. The script uses feminine Hindi |
| Starting language | Hindi. Switching is off | |
| Background sound | **No sound** | "Quiet office" is loud enough to look like talking, and makes us sound like a call centre |
| Nudge quiet callers | "Hello, kya aap line par hain?" after 8 seconds, then hang up | |
| Max call length | 2 minutes | Calls cost ₹3.50 a minute |

## Versions

| Version | What changed |
|---|---|
| 1 | First script |
| 2 | No background sound |

## Trying a call
Run `npm run dev` with `SARVAM_FAKE=0`, then open `/voice-test`. It uses real credits.
