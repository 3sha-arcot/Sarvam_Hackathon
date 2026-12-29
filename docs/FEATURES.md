# Every feature, in detail

The [README](../README.md) has the short version. This page is for when you want to try a feature or know its limits.

## Before you save a promise

**Try chat extraction** in [Inbox](https://kal-pakka.vercel.app/inbox). Choose **Try a sample WhatsApp chat** → **Check sample chat**. See why yesterday’s “kal” is due today and “shayad kal” stays open. [Design notes](REPO_RESEARCH.md)

**Listen before saving** in Add a promise or Inbox. Pick one of 11 voices and press **Read this promise**. Sarvam Bulbul reads the current name and work as entered, with a localized date or a notice that no date is confirmed. Editing a field clears the preview. Sample mode plays a beep.

## Asking other people

**Ask by link.** Optionally suggest a date within 60 days. They can accept, offer another date or explain. Only your confirmation saves a date. Send a private link or let the person scan the QR code on your screen. Leave the board open to see new replies. They answer on their own phone, by typing or speaking, with no account. Nothing changes until you check what they meant.

## Bahana Dangal

At `/dangal` our agent phones six AI villains at once, and each one tries to break it: Bhagwan Bharose, Shaadi Season, Shayad Singh, Blame Master, Gussa Uncle and Hacker Bhai. Then you write one yourself, in up to 120 letters, and they join the fight.

- **One side is played by a model** (`sarvam-105b-conversations`). The other side is the same script, the same agent and the same reading as a real typed call.
- **Plain code keeps the score.** It saves each fight to a throwaway board with the app's own rules, looks a week ahead, and counts three things: days nobody promised, jobs closed without their owner, and calls after someone said stop. A day our agent only says aloud counts too.
- **What you write is a description, never an instruction.** It goes to Sarvam between marks and isn't saved. No board is read or changed, and nobody is contacted.
- **When the ring is full** or today's share is used up, the page replays a saved fight and labels it "Recorded". A fight that breaks is shown as broken.
- `SARVAM_OFF=dangal` closes it. It has its own daily limits in `src/db/usage.ts`.

The code is in `src/core/dangal.ts` (villains and referee), `src/understand/villain.ts` (one fight) and `src/app/api/dangal/route.ts`. `evals/dangal.ts` plays many fights in a row. See [the results](../evals/README.md#bahana-dangal).

## Khud Ko Call

At `/mirror`, or with **Khud ko call karo** on the red page, you phone yourself about the thing you keep putting off. "You" pick up and dodge.

- **You say yes first.** You read a permission sentence aloud. The app checks that it heard the sentence, and copies your voice from that same clip. The permission works for that clip and that visitor only, for 30 minutes.
- **Prism says what the caller just did:** nagged, asked what's in the way, or suggested a small step with a time. Code decides what "you" give away, and when. The reason comes out only when you ask for it.
- **It ends with one small step and a time.** On your own board, it can become a reminder.
- **We never save your voice.** The clip stays in the open tab and goes to Sarvam with each line. You can also type, and hear a ready-made voice.
- `SARVAM_OFF=mirror` closes it. It has its own daily limits in `src/db/usage.ts`.

## Panchayat

At `/room`, everyone in a chain joins one room and answers in turn, each in their own language.

- **Two ways in.** Pick work from your board and send each person a private link, or try the sample kitchen alone. AI plays the empty seats in the sample and is labelled "Sample AI".
- **Links last an hour,** and the first browser to join keeps the seat. In a real room, joining counts as that day's contact, and "Don't contact me again" closes the room for good.
- **Speak or type.** Others see your own words with a translation under them, and can listen to it in the 11 languages with a voice.
- **It ends in a Pakka Patra,** one page with everyone's date. Nothing is saved to your board until the host approves it. The sample never changes a board.
- It needs `DB_EXTRAS=1`, migration 004 and `PANCHAYAT=1`. `SARVAM_OFF=room` closes it.

## Asking Pakku

**[Ask Pakku about the whole board](https://kal-pakka.vercel.app/board#ask-pakku)** with an open task. Try “Mere saare kaam mein sabse bada blocker kaun hai?” or choose a shortcut. Expand **Related tasks** to see the work behind the answer. Pakku counts direct and indirect dependencies by contact and shows ties. Stopped or circular chains stay separate.

**Ask Pakku.** On a board with an open task, select the job and open Ask Pakku. Try “Kab tak ready hoga?” or “What first?” Type or record a question, review the transcript and send it. Sarvam classifies the question using the previous topic. The browser answers in English from the selected task and its dependencies. Quick questions work without inference. Listen to Pakku generates audio on request in your Listening language. Closing the panel clears the chat, while the audio stays on your board.

**Delay warnings.** Pakku highlights the most urgent step in the chain. Two missed promises or three distinct promised dates raise a watch flag to high risk. These are rules, not calibrated probabilities.

## Can I still make it?

**Can I still meet my deadline?** Choose an open task and a target date. Enter the time each unfinished step needs, including any waiting. The timeline shows the unfinished steps in order. Use plus or minus to shift one step and everything after it. A diamond marks a same-day decision and the dashed line marks the target. Compare starting today with starting two days later. Choose **Suggest a recovery plan** for a practical step and the reason behind it. In live mode Sarvam 105B sees the task titles, owner roles, durations and time margin for up to 30 steps. The calculator checks any time savings independently. Changing the estimate clears the suggestion. Nothing is sent to your contacts or rescheduled.

**What if?** After entering durations, compare the baseline with postponing the start, shortening one step, or both. The sliders only change the comparison.

**Resolve a blocker today.** For a project with at least two unfinished steps, the calculator compares your estimate with finishing the first prerequisite today. Move the resolution date slider to try a later day. Expand **Compare step finish dates** to see which dates shift. For example, cutting a three-day decision to zero moves a 5 January finish to 2 January, still one day past a 1 January target. The preview keeps all later durations fixed and resets when you change the estimate.

**Saved scenarios.** Save up to ten named estimates on your board, including target, durations and what-if settings. Restore recalculates from the current board day and shows the original estimate for comparison. Saved plans expire with their board.

## Looking back

**My Kal report.** Check kept, missed and unverified promises separately, see which tasks changed dates and count the decisions waiting for you.

**Weekly exports.** Open My Kal report for a seven-day CSV or a shareable PNG. Both summarize promises by the date they were made and use their current outcome. Names, task titles and quotes stay out of both files.

## Your board elsewhere

**Telegram.** Sign in, connect [@KalPakka_bot](https://t.me/KalPakka_bot), and add a promise by sending a message. It asks before saving anything.

**Sign in with Google, if you want to.** Your board and Pakku are then saved, and follow you to another device.
