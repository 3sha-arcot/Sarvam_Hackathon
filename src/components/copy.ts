// Lines written for the new screens, in English and Hindi. Add a language by adding a column.
// Every other language shows the English line, marked as English, so a screen reader says it properly.
// The Hindi is a draft for native review, like the labels in messages.ts.
const COPY = {
  // The frame around every page
  home: ["Kal Pakka, home", "Kal Pakka, मुख्य पेज"],
  skip: ["Skip to the page", "सीधे पेज पर जाएँ"],
  jumpTo: ["Go anywhere", "कहीं भी जाएँ"],
  sampleTitle: ["Sample mode.", "सैंपल मोड।"],
  sampleText: ["Sarvam is off here, so what it would read, say or translate is made up.", "यहाँ Sarvam बंद है, इसलिए जो वह पढ़ता, बोलता या अनुवाद करता, वह बनावटी है।"],
  footPromise: ["It says it’s an AI. It calls at most three times about one job. If someone says stop, it stops.", "यह बताता है कि यह AI है। एक काम के लिए ज़्यादा से ज़्यादा तीन कॉल। कोई मना करे, तो बस।"],
  footBuilt: ["Built with Sarvam for the Year-End Hackathon 2026.", "Sarvam के साथ, Year-End Hackathon 2026 के लिए बनाया गया।"],
  code: ["The code", "कोड देखें"],
  board: ["The kitchen story", "रसोई की कहानी"],
  game: ["Bahana Challenge", "बहाना चैलेंज"],

  // The jump list
  jumpHint: ["A page, a task or a setting", "पेज, काम या सेटिंग"],
  jumpNone: ["Nothing here has that name. To look through what people said, use Search.", "इस नाम का कुछ नहीं मिला। लोगों ने क्या कहा, यह ढूँढने के लिए “खोजें” पर जाएँ।"],
  jumpPages: ["Go to", "यहाँ जाएँ"],
  jumpTasks: ["On your board", "आपके बोर्ड पर"],
  jumpLook: ["Change", "बदलें"],

  // How it looks
  look: ["How it looks", "यह कैसा दिखे"],
  theme: ["Light", "रोशनी"],
  themeAuto: ["Same as this device", "जैसा इस डिवाइस पर है"],
  themeLight: ["Day", "दिन"],
  themeDark: ["Night", "रात"],
  air: ["In the air", "हवा में"],
  airPaper: ["Bits of paper", "काग़ज़ के टुकड़े"],
  airSnow: ["Snow", "बर्फ़"],
  airStill: ["Nothing moves", "कुछ न हिले"],
  lookNote: ["Kept in this browser only. If your device asks for less motion, nothing drifts either way.", "यह सिर्फ़ इसी ब्राउज़र में रहता है। अगर आपका डिवाइस कम हलचल चाहता है, तो कुछ नहीं उड़ेगा।"],

  // Inbox
  drop: ["Drop it here", "यहाँ छोड़ें"],
  dropOr: ["or", "या"],
  dropAsk: ["Say yes to sharing it, just above. Then we can read", "पहले ऊपर साझा करने की हाँ करें। फिर हम पढ़ पाएँगे:"],
  dropRead: ["Read", "पढ़ें:"],
  found: ["What it found", "क्या मिला"],
  foundNone: ["Each promise shows up here with the words it came from. You say which ones are right.", "हर वादा यहाँ उन्हीं शब्दों के साथ दिखेगा जिनसे वह निकला। सही कौन सा है, यह आप बताएँगे।"],
  seeAll: ["See the whole file", "पूरी फ़ाइल देखें"],

  // Bahana Challenge
  gameRule: ["Kal Pakka asks for one firm day. You have 45 seconds to dodge politely.", "कल पक्का एक पक्का दिन पूछेगा। आपके पास 45 सेकंड हैं, तमीज़ से टालिए।"],

  // Home: the first screen
  heroTitle: ["“Kal ho jayega” isn’t a date.", "“कल हो जाएगा” कोई तारीख नहीं है।"],
  heroText: ["Kal Pakka calls the people who said it, finds who is really holding things up, and tells you when it’s you.", "जिसने यह कहा, कल पक्का उसे कॉल करता है, पता लगाता है कि काम असल में कहाँ अटका है, और बताता है जब बात आप पर रुकी हो।"],
  heroNote: ["No account needed. The kitchen story uses sample data, and calls happen in your browser, so nobody’s phone rings.", "अकाउंट की ज़रूरत नहीं। रसोई की कहानी सैंपल डेटा पर है, और कॉल आपके ब्राउज़र में होती है, इसलिए किसी का फ़ोन नहीं बजता।"],
  heroGame: ["Or play the Bahana Challenge", "या बहाना चैलेंज खेलें"],
  tear: ["Tear off a page", "एक पन्ना फाड़ें"],
  tearHint: ["Pull a corner, or press the button.", "कोना खींचें, या बटन दबाएँ।"],
  tearStop: ["Stop the pages", "पन्ने रोकें"],
  face1: ["“Kal,” says the carpenter. Which day is that?", "मिस्त्री कहता है, “कल”। यानी कौन सा दिन?"],
  face2: ["“Jaldi” isn’t a day either. So it asks again.", "“जल्दी” भी कोई दिन नहीं है। इसलिए फिर पूछता है।"],
  face3: ["He’s stuck, because the wiring isn’t done. So it asks if it may call the electrician.", "वह अटका है, क्योंकि वायरिंग नहीं हुई। तो यह बिजली वाले को कॉल करने की इजाज़त माँगता है।"],
  face4: ["The electrician is waiting too. Nobody told him where the switches go. That’s you.", "बिजली वाला भी रुका है। किसी ने बताया ही नहीं कि स्विच कहाँ लगेंगे। यानी आप।"],
  face5: ["You answer. Now there’s a real day to hold them to.", "आप जवाब देते हैं। अब एक असली तारीख है, जो उन्हें निभानी है।"],
} satisfies Record<string, [en: string, hi: string]>;

export type CopyKey = keyof typeof COPY;
export const copyIn = (lang: string, key: CopyKey) => COPY[key][lang === "hi-IN" ? 1 : 0];
/** False when the line will come out in English inside another language. */
export const hasCopy = (lang: string) => lang === "en-IN" || lang === "hi-IN";
export { COPY };
