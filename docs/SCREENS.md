# Screens, words and look

Card D0. **Nothing here is final until all four of us agree.** Everything shown is sample data.

![Five phone screens: home, board, call, Asli kal aap, and game result](screens/sketch.png)

Open [`screens/sketch.html`](screens/sketch.html) in a browser to look closer or change something.

## The idea

A tear-off wall calendar. Every promise is a page.

| Page | Means |
|---|---|
| Grey, "kab? / kal" | They said "kal ho jayega", but there's no date |
| Dark, "BUDH / 30" | A real date |
| **Red, "ASLI KAL / AAP"** | It's you |

Red means "it's you" and nothing else, so it still surprises people. The one exception is the game's stamp.

**The chain** runs downwards: what you want at the top, and the thing holding it up at the bottom. Dashed lines say "waiting for". Only the last page has a button, because that's the only place where doing something helps.

## The four tabs

![Three phone screens from the live site: the link the carpenter sees, help when you can't decide, and the timeline](screens/phones.png)

| Tab | What it's for |
|---|---|
| Today | The board. Under it: what holds up the most, what needs your yes or no, the day in short, and a plan from the teammate |
| Inbox | Files and chats come in. Each line that was found is a page you accept or turn down. Clear ones can be ticked and saved together |
| Search | What did they say? The answer always shows the quotes |
| Settings | Languages, what works today and how much is left, your data, and delete everything |

Sample mode has a banner on every tab, and anything made up says "Sample" next to it.

## Colours

| Name | Light | Dark | Used for |
|---|---|---|---|
| Wall | `#D5E4DE` | `#10201E` | Background, like a painted wall |
| Paper | `#FFFFFF` | `#1D302D` | Calendar pages and fields |
| Ink | `#14273D` | `#E6F0EC` | Words, dates and buttons |
| Soft | `#4C6072` | `#A3B8B2` | Smaller notes |
| Red | `#C4202F` | `#D6404B` | "Asli kal: aap" |

## Font

**Anek Devanagari**, for everything. It has Roman and Hindi letters in one font, so a Hindi quote doesn't look out of place. Dates and headlines use its narrow, heavy style. It comes with the app, so nothing is sent to Google when someone visits.

## Every word

The app speaks simple English, and the key moments stay in Hinglish. The Hinglish column is ready if we want to switch a line.

### 1. Home

| English | Hinglish |
|---|---|
| "Kal ho jayega" isn't a date. | "Kal ho jayega" koi date nahi hai. |
| Your New Year resolution is stuck on other people's "kal". Kal Pakka calls them, finds who is really holding things up, and tells you when it's you. | Aapka New Year resolution doosron ke "kal" par atka hai. Kal Pakka unhe call karta hai, pata lagata hai ki kaam sach mein kiske paas ruka hai, aur agar aap ho toh aapko bhi batata hai. |
| Start the kitchen story | Kitchen ki kahani shuru karein |
| Sample data. No account needed. | Yeh sample data hai. Account ki zaroorat nahi. |

### 2. Board: one line for each next step

| The plan says | English | Hinglish |
|---|---|---|
| `wait`, with a date | We'll check on Wednesday 30 December. | Budhvaar ko poochhenge. |
| `wait`, called today | We called today. One call a day is the limit. | Aaj baat ho chuki hai. Din mein ek hi call. |
| `wait_for_blocker` | Waiting for the electrician, so we won't call. | Electrician ka intezaar hai, isliye call nahi karenge. |
| `call_them` | No date yet. **Call the carpenter** | Abhi tak koi date nahi. **Carpenter ko call karein** |
| `remind_them` | Due tomorrow, and they said a reminder is fine. **Remind the carpenter** | Kal ka din hai, aur unhone yaad dilane ko kaha tha. **Yaad dilayein** |
| `ask_you_if_done` | The day has come. Did it get done? **Yes, it's done / No, not yet** | Din aa gaya. Kaam hua? **Haan, ho gaya / Nahi, abhi nahi** |
| `ask_you_for_input` | Everyone is waiting for you. **Send my answer** | Sab aapka intezaar kar rahe hain. **Jawab bhejein** |
| `hand_back`, 3 calls | We called 3 times and got no date. This one needs you. **It's done now** | Teen baar call kiya, date nahi mili. Ab aap dekhiye. **Ab ho gaya** |
| `hand_back`, a loop | The carpenter and the electrician are waiting for each other. Someone has to go first, and only you can say who. **Let the carpenter go first** | Dono ek doosre ka intezaar kar rahe hain. Pehle kaun, yeh aap hi bata sakte hain. **Pehle carpenter** |
| `hand_back`, waiting for someone in a loop | Waiting for the carpenter, who is stuck too. | Carpenter ka intezaar hai, aur woh bhi ruke hue hain. |
| `hand_back`, stuck | We can't call the electrician again, so this one needs you. Did someone else do it: Wiring? **Yes, it's done** | Electrician ko ab call nahi kar sakte. Kya yeh kaam kisi aur ne kar diya: Wiring? **Haan, ho gaya** |
| `nothing`, done | Done. | Ho gaya. |
| `nothing`, stopped | Stopped. We won't call about this. | Band. Iske liye call nahi karenge. |

Other words: **waiting for / iska intezaar hai**, **was waiting for / iska intezaar tha**, **Promised: / Vaada:**, **Missed: / Vaada toota:**, **Today / Aaj**, **Sample story. You move the date. / Sample kahani. Date aap badalte hain.**, **Add a promise / Vaada jodein**.

### Add a promise

| English | Hinglish |
|---|---|
| What did they promise? | Unhone kya kaha? |
| Hold to speak | Dabakar boliye |
| Upload a voice note | Voice note daalein |
| When did they say it? | Kab kaha tha? |
| "Kal" counts from this day. | "Kal" isi din se gina jayega. |
| Is this right? | Yeh sahi hai? |
| Yes, save it / Change it | Haan, save karein / Badlein |

### 3. Call

| English | Hinglish |
|---|---|
| Calling the carpenter | Carpenter ko call |
| You play the carpenter. | Carpenter aap hain. |
| Listening to you / Agent is speaking | Sun rahe hain / Agent bol raha hai |
| End call / Type instead | Call khatam karein / Likhkar baat karein |

### 4. Asli kal: aap

| English | Hinglish |
|---|---|
| **Asli kal: aap** | **Asli kal: aap** |
| The carpenter and the electrician are both waiting for you. | Carpenter aur electrician, dono aapka intezaar kar rahe hain. |
| Send my answer | Jawab bhejein |
| We'll tell the electrician on the next call. | Agli call mein electrician ko bata denge. |

### 5. Game result

| English | Hinglish |
|---|---|
| You escaped | Bach gaye |
| Pinned down | Pakde gaye |
| Share my words, without my name, to help test Hinglish AI | Mere shabd, bina naam ke, Hinglish AI ki testing ke liye share karein |
| Share my card / Play again | Card share karein / Phir se khelein |

The consent box starts empty.

## Please check

- Claude wrote the Hinglish. **A fluent speaker should read it aloud** and change anything that sounds like a bank's call centre.
