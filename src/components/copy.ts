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

  // Home: one promise, followed to its end
  storyTitle: ["Follow one “kal” to the end", "एक “कल” का पीछा, आख़िर तक"],
  storyNote: ["A sample story. The names and dates are made up.", "यह एक सैंपल कहानी है। नाम और तारीखें बनावटी हैं।"],
  cabinets: ["Kitchen cabinets", "किचन कैबिनेट"],
  wiring: ["Wiring", "वायरिंग"],
  switches: ["Switch positions", "स्विच की जगह"],
  carpenter: ["Carpenter", "बढ़ई"],
  electrician: ["Electrician", "बिजली वाला"],
  you: ["You", "आप"],
  waitingFor: ["waiting for", "इसका इंतज़ार"],
  noDate: ["No date yet", "अभी कोई तारीख नहीं"],
  toldOn: ["Promised for Wednesday", "बुधवार का वादा"],
  stillOpen: ["Still open", "अभी बाकी है"],
  hasDay: ["Has a day now", "अब तारीख है"],
  answered: ["You answered", "आपने जवाब दिया"],
  st1: ["Someone gives you their word", "कोई आपसे वादा करता है"],
  st1t: ["Say it, type it, or add a photo of the chat. It keeps their exact words and the day they meant.", "बोलिए, लिखिए, या चैट की फ़ोटो डालिए। यह उनके असली शब्द और दिन, दोनों रखता है।"],
  st2: ["Wednesday comes. Nothing happened", "बुधवार आया। कुछ नहीं हुआ"],
  st2t: ["It asks you first. If it isn’t done, the old date comes down. It never makes up a new one.", "पहले आपसे पूछता है। काम नहीं हुआ, तो पुरानी तारीख हट जाती है। नई तारीख यह खुद कभी नहीं बनाता।"],
  st3: ["It calls, and listens for the reason", "कॉल करता है, और वजह सुनता है"],
  st3t: ["The carpenter isn’t lazy, he’s stuck. So it stops chasing him and asks if it may call the electrician.", "बढ़ई आलसी नहीं है, अटका हुआ है। तो यह उसका पीछा छोड़कर बिजली वाले को कॉल करने की इजाज़त माँगता है।"],
  st4: ["The thread ends at you", "धागा आप पर आकर रुकता है"],
  st4t: ["The electrician has a question that only you can answer. This is the one time anything turns red.", "बिजली वाले का एक सवाल है, जिसका जवाब सिर्फ़ आपके पास है। लाल रंग बस यहीं दिखता है।"],
  st5: ["You answer once", "आप एक बार जवाब देते हैं"],
  st5t: ["Your part is done. The wiring and the cabinets are not, so they stay open.", "आपका काम हो गया। वायरिंग और कैबिनेट का नहीं, इसलिए वे खुले रहते हैं।"],
  st6: ["Now there’s a day", "अब एक तारीख है"],
  st6t: ["It passes your answer on, and the electrician names a day. The cabinets come after that.", "यह आपका जवाब पहुँचाता है, और बिजली वाला एक दिन बताता है। कैबिनेट उसके बाद।"],

  // Home: what else it does
  readTitle: ["It reads the paper, and stays suspicious", "यह काग़ज़ पढ़ता है, और शक भी करता है"],
  readText: ["Add a quotation, a chat screenshot or a long recording. It shows you each line it relied on, and you decide which are promises.", "कोटेशन, चैट का स्क्रीनशॉट या लंबी रिकॉर्डिंग डालिए। हर बात के साथ असली लाइन दिखती है, और वादा कौन सा है, यह आप तय करते हैं।"],
  readNote: ["An example, not a live reading. Pick a line.", "यह एक उदाहरण है, लाइव नहीं। कोई लाइन चुनें।"],
  read1: ["An estimate, so no date is saved. It asks you.", "यह अंदाज़ा है, इसलिए तारीख सेव नहीं होती। यह आपसे पूछता है।"],
  read2: ["A clear promise. You still say yes before it goes on your board.", "साफ़ वादा। फिर भी, बोर्ड पर जाने से पहले आपकी हाँ चाहिए।"],
  read3: ["This one is waiting for you.", "यह आपके लिए रुका है।"],
  sayTitle: ["You answer once. They hear it in their language", "आप एक बार जवाब दें। वे अपनी भाषा में सुनें"],
  sayText: ["You check your words, and it carries them over as text, sound or a page. Numbers and “don’t” are checked on the way.", "आप अपने शब्द जाँचते हैं, और यह उन्हें टेक्स्ट, आवाज़ या पन्ने में पहुँचाता है। नंबर और “मत” की जाँच होती है।"],
  sayNote: ["Real translations by Sarvam, recorded on 26 December 2026.", "Sarvam के असली अनुवाद, 26 दिसंबर 2026 को रिकॉर्ड किए गए।"],
  askTitle: ["It remembers who said what", "किसने क्या कहा, इसे याद रहता है"],
  askText: ["Ask in any language. Their own words come first, with the day they said them.", "किसी भी भाषा में पूछिए। पहले उनके असली शब्द मिलेंगे, और वह दिन जब उन्होंने कहा।"],
  askNote: ["From the sample story.", "सैंपल कहानी से।"],
  askSaid: ["Carpenter, on Monday 28 December", "बढ़ई, सोमवार 28 दिसंबर को"],

  runTitle: ["Watch a recorded run", "रिकॉर्ड किया हुआ डेमो देखें"],
  runText: ["79 seconds, with sound. It was recorded on 26 December with sample data: the replies are typed, the waiting is cut out, and the narrator is an AI voice.", "79 सेकंड, आवाज़ के साथ। 26 दिसंबर को सैंपल डेटा पर रिकॉर्ड हुआ: जवाब टाइप किए गए हैं, इंतज़ार काट दिया गया है, और आवाज़ AI की है।"],
  runSave: ["Download the video", "वीडियो डाउनलोड करें"],

  fairTitle: ["Fair to the person being called", "जिसे कॉल जाती है, उसके साथ भी इंसाफ़"],
  fair1: ["It says it’s an AI, and that the call is recorded, in its first sentence.", "पहले ही वाक्य में बताता है कि यह AI है, और कॉल रिकॉर्ड हो रही है।"],
  fair2: ["Three calls about one job at most, and one a day.", "एक काम के लिए ज़्यादा से ज़्यादा तीन कॉल, और दिन में एक।"],
  fair3: ["If they say no more calls, that’s the end of it.", "वे कहें कि और कॉल नहीं, तो बात वहीं ख़त्म।"],

  dareTitle: ["Think you can dodge it?", "क्या आप इससे बच पाएँगे?"],
  dareText: ["Be the tailor, the carpenter or the AC mechanic. It asks for one firm day, and you have 45 seconds of excuses.", "दर्ज़ी, बढ़ई या AC मिस्त्री बनिए। यह एक पक्का दिन माँगेगा, और आपके पास बहानों के 45 सेकंड हैं।"],
  dareGo: ["Play the Bahana Challenge", "बहाना चैलेंज खेलें"],
} satisfies Record<string, [en: string, hi: string]>;

export type CopyKey = keyof typeof COPY;
export const copyIn = (lang: string, key: CopyKey) => COPY[key][lang === "hi-IN" ? 1 : 0];
/** False when the line will come out in English inside another language. */
export const hasCopy = (lang: string) => lang === "en-IN" || lang === "hi-IN";
export { COPY };
