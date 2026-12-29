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
| 3 | Code writes the first line. Asks for a day twice at most. Ends the call once it knows the blocker. **The website uses this one** |
| 4 | **The phone line uses this one.** Same script as 3, with other default values: no calendar, so it says "kal" back without a weekday, the sample name Riya, and no reminder offer |

The dashboard still lists `call_type`, `today`, `promise_history` and `customer_answer`. Version 3 doesn't use them.

## The phone line
Since Dec 29, **Deploy > Inbound calls > Kal Pakka phone line** answers a rented number at any hour. A caller sends no variables, so the agent uses the defaults of version 4. Nothing is saved to a board. Calls stop at 2 minutes and use the same credits as the website, but none of our daily limits apply. To switch it off, pause it there. The number renews every month until it's released under **Phone numbers**. The number is on the home page, in `src/components/PhoneDoor.tsx`. `SARVAM_OFF=phone` and a new deploy hides it.

## Known limits
- It repeats dates like "2 tareekh" without a weekday, because it kept naming the wrong one. Our code works out the real date.
- It misheard the typed word "bara" (12) as 30 in 2 of 3 tries.

- Told that "kal" is Monday, it repeated that on a Monday, and it accepted "kal ya parso" without asking which one (8 of 9 typed tries on Dec 28). In typed chats code now corrects the weekday and asks "Dono mein se kaunsa ek din pakka maanun?" once. After that: 9 of 9 asked, and no wrong weekday in 18 tries. Rewording the script fixed this too, but then it offered a reminder less often, so the script only got one new line: never mark work done because they say so. **That line isn't in the dashboard yet**, so the voice agent still runs version 3 and can make all three mistakes.
- An AI villain said "din toh kal bhi aa sakta hai aur parson bhi", and it answered "mangalvaar ya budhvaar tak ho jayega". Another said there was no chance of Tuesday, and it asked about Tuesday again. In typed chats code now asks which of the two days it is, and never offers a day again that they turned down, unless they bring it up. On Dec 28 it offered a refused day in 4 of 4 tries before the last part of that rule, and in 0 of 4 after it. Code also reads "somwar" now, not only "somvaar". The voice agent can still do both.
- It says a day back that isn't a promise. AI villains made it do this in 14 of the first 200 typed fights on Dec 28: "kal tak ho jayega" after "kal phir kisi ki shaadi hai", "kal bataunga" or "kal tak toh aana hi nahi hai". In typed Hindi chats code now checks each day it states. If they never gave that day for the work, it asks "Toh kaam pakka kis din tak ho jayega?" once, and after that says no day is fixed. In the next 200 fights it happened twice. The voice agent isn't checked this way while it talks. After a voice call the app reads the words again and applies the same rules, so such a day isn't saved as a promise.
- It offers a reminder "one day before" even when the work is due tomorrow (12 of 12 typed tries). Rewording the script either didn't help or broke other days, so in typed chats our code takes the question out. The voice agent can still ask it. Nothing goes wrong if they say yes, because we never call twice in a day.
- After a date by number, like "5 tareekh", it offered a reminder in only 4 of 10 tries.
- It takes a pause as the end of a sentence. "Achha, theek hai… parso tak kar dunga" with a gap in the middle lost the "parso", and no date was saved.
- Now and then it repeats their sentence as if it were them ("shanivaar tak laga dunga").

## Does it remember?
`agent/memory.ts` holds nine short typed calls and checks what the agent says. It uses real credits, a very small amount. Leave a minute between runs, because Sarvam allows 60 chat requests a minute.

```
node --conditions=react-server --env-file=.env.local agent/memory.ts
```

| Check (Dec 25, typed) | Result |
|---|---|
| Follow-up calls that repeat the earlier promise exactly, and only once | 5 of 5, in both runs |
| The customer's answer, and news about someone else's work | 2 of 2, in both runs |
| Reminder offered only when it makes sense | 1 of 2, then 2 of 2 after the fix above |

These calls were written by Claude. By voice, with version 3 (Dec 25, a synthetic Hindi voice): the agent repeated the earlier promise in all 12 follow-up calls to the carpenter, 10 on the live site and 2 on a laptop. It passed on the customer's answer in the one call we tried.

## How fast it replies

Measured on Dec 26 over 20 voice calls with a synthetic Hindi voice (Bulbul) in Chrome on a laptop, on one home connection. From the last sound of the caller's line to the agent's first sound, read from the audio messages on the call:

| | Result |
|---|---|
| Replies timed | 48 |
| Middle wait | 1.0 s |
| 9 in 10 were within | 1.1 s |
| Longest | 1.3 s |
| Press "Start call" to the agent's first sound, live site, 11 calls | 2.8 s in the middle, 3.2 s at most |

Six of the 48 came out under 0.6 s, three of them under 0.1 s. That is too quick to be a reply, so the agent had most likely started on a pause in our line. Without those three, the numbers above don't change. A real person in a noisy room may wait longer.

The same calls: 9 games on the live site and 1 on a laptop all ended by themselves with a result card. The 9 story calls where the contact said "parso" all saved Friday 1 January, which is right. One more story call said nothing, because our test script had a bug. After 2 story and 9 game calls, the live site's limit of 12 voice minutes per address switched the next call to typing, as it should.

## Trying a call
Run `npm run dev` with `SARVAM_FAKE=0`, then open `/voice-test`. It uses real credits. With `SARVAM_FAKE=1`, only typing works, with fixed replies. The practice call works only in development. On the public site, every call must be booked with `POST /api/calls`.
