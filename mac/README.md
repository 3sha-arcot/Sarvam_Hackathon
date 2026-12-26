# Pakku on your Mac

The calendar pet from [Kal Pakka](https://kal-pakka.vercel.app/pet), floating over everything you do. You need macOS 14 or newer and Apple's command line tools (`xcode-select --install`).

```bash
git clone https://github.com/3sha-arcot/Sarvam_Hackathon
cd Sarvam_Hackathon
./mac/build.sh
```

It builds `mac/build/Pakku.app` and opens it. To keep the app, drag it into Applications. We share the code instead of a ready-made app, because macOS blocks downloaded apps that aren't registered with Apple.

## Living with it

- **Click** it to add a reminder or someone's promise. **Drag** it by its thread. High up it hangs on a nail, and near the bottom it drops to its feet.
- The strip on its forehead and the menu bar both count down to the next thing.
- Leave it alone for 3 minutes and it makes a bed and goes to sleep, or press ⌃⌥⌘Z to send it there now. It gets up when you touch it, or when a reminder comes close.
- Clicks beside the pet go to the window behind it.

| Keys, from any app | What it does |
|---|---|
| ⌃⌥⌘K | Talk to it, add something |
| ⌃⌥⌘D | The most urgent one is done. A promise asks you first |
| ⌃⌥⌘S | 10 more minutes |
| ⌃⌥⌘P | Tickle it |
| ⌃⌥⌘Z | Put it to bed, or wake it |
| ⌃⌥⌘H | Hide it, or call it back |

macOS itself uses none of these. It doesn't tell us when another app does, so if one acts oddly, look there first.

To quit, use the calendar icon in the menu bar. "Open when I log in" is there too.

## Good to know

- The app shows the website's own pet page, so it needs the internet to start.
- Reminders are kept on your Mac. A reminder still rings while the pet is hidden, but not after you quit.
- The app has its own board, separate from your browser's. "Open the board" shows it. Like every board, it's deleted after two days.
- The microphone is used only while you speak a promise, and macOS asks you first.

## For developers

`./mac/build.sh http://localhost:3000` builds a pet for your own copy, while `npm run dev` runs. The window, the keys and the menu are in `KalPakkaPet.swift`. How the pet looks, feels and talks is in `src/components/pet/`, and `shell.ts` there lists every message between the two.
