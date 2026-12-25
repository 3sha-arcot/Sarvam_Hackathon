# The voice agent

`prompt.ts` is the one script. The voice agent and the text version both use it.

`src/voice/script.ts` turns the contract's variables into the five the script reads. Code writes the calendar and the agent's first line. When the model chose its own opening, it made up news about the work.

| The script reads | Made from |
|---|---|
| `customer_name`, `task` | the same names |
| `calendar` | `today`, as `YYYY-MM-DD` |
| `first_line` | `call_type`, `promise_history` (only the words of the last promise) and `customer_answer` |
| `offer_reminder` | `yes` on a first call |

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
| 3 | Code writes the first line. Asks for a day twice at most. Ends the call once it knows the blocker |

The dashboard still lists `call_type`, `today`, `promise_history` and `customer_answer`. Version 3 doesn't use them.

## Known limits
- It repeats dates like "2 tareekh" without a weekday, because it kept naming the wrong one. Our code works out the real date.
- It misheard the typed word "bara" (12) as 30 in 2 of 3 tries.

## Trying a call
Run `npm run dev` with `SARVAM_FAKE=0`, then open `/voice-test`. It uses real credits. With `SARVAM_FAKE=1`, only typing works, with fixed replies. The practice call works only in development. On the public site, every call must be booked with `POST /api/calls`.
