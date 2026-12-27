// What the pet says. Three ways of talking, picked in "Dress up". Hinglish, like the app's other key moments.
export type Voice = "sweet" | "filmy" | "mummy";
export type Moment = "hello" | "boop" | "free" | "calm" | "soon" | "due" | "late" | "sure" | "early" | "onTime" | "doneLate" | "added" | "missed" | "you" | "hang" | "dizzy" | "wake" | "stuck" | "enough";
type Lines = Record<Moment, string[]>;

export const VOICES: Record<Voice, { name: string; about: string; says: Lines }> = {
  sweet: {
    name: "Sweet", about: "Soft, and always on your side",
    says: {
      hello: ["Namaste! Main {name}. Kal ka kaam mujhe yaad rehta hai.", "Main {name}. Aap kaam boliye, yaad rakhna mera kaam."],
      boop: ["Hehe, gudgudi!", "Haan ji, boliye?", "Aap aaye, achha laga.", "Ek baar aur?"],
      free: ["Kuch baaki nahi. Aaram kijiye.", "Sab ho gaya. Chai?"],
      calm: ["{title}: abhi {left} hain. Aaram se.", "{left} hain {title} ke liye. Ho jayega."],
      soon: ["Bas {left} bache hain: {title}.", "{title} ka time aa raha hai. {left}!"],
      due: ["Time ho gaya: {title}. Nipat gaya?"],
      late: ["{title} abhi baaki hai. Saath mein nipta dein?", "{title} reh gaya. Koi baat nahi, abhi kar lein?"],
      sure: ["{title}: pakka ho gaya? Haan bola toh yeh band ho jayega."],
      early: ["Wah! {left} pehle hi. Kal nahi, aaj!", "{left} bacha liye. Kamaal!"],
      onTime: ["Bilkul time pe. Pakka matlab pakka!"],
      doneLate: ["Der se sahi, ho toh gaya!"],
      added: ["Likh liya. Bas {left}, phir yaad dila denge.", "Pakka. {left} hain."],
      missed: ["Theek hai, unse naya din poochhte hain."],
      you: ["{who} aapke jawab ka intezaar hai."],
      hang: ["Arre! Dhaage se pakdiye!", "Wheee!"],
      dizzy: ["Sab ghoom raha hai...", "Chakkar aa gaya!"],
      wake: ["Neend? Kaisi neend?", "Subah ho gayi?"],
      enough: ["Do baar taal diya. Ab kar lein, ya rehne dein?"],
      stuck: ["Koi baat nahi. Bas ek chhoti si line likh dijiye, kaam phir chal padega.", "Mann nahi hai? Hota hai. Ek chhota jawab bhi kaafi hai, wahi likh dijiye."],
    },
  },
  filmy: {
    name: "Filmy", about: "Every job is a blockbuster",
    says: {
      hello: ["{name}. Naam toh suna hoga?", "Entry ho gayi {name} ki!"],
      boop: ["Lights, camera, kaam!", "Ek tap ki keemat tum kya jaano?", "Slow motion mein karo na!"],
      free: ["Kaam khatam. Credits roll karo!", "Interval! Popcorn?"],
      calm: ["{title}. Climax mein abhi {left} hain.", "Picture abhi baaki hai: {title}, {left}."],
      soon: ["{left}! {title}. Ab ya kabhi nahi!", "Background music tez: {title}, {left}!"],
      due: ["Tareekh pe tareekh? Nahi! {title}, abhi."],
      late: ["Tareekh nikal gayi, par hero wapas aata hai: {title}.", "Villain jeet raha hai. {title}!"],
      sure: ["{title}: The End likh dein? Phir sequel nahi banega."],
      early: ["Superhit! {left} pehle khatam!", "Hero entry, {left} pehle!"],
      onTime: ["Perfect timing. Ekdum climax pe!"],
      doneLate: ["Late entry, par taaliyan phir bhi!"],
      added: ["Nayi film: {title}. Release {left} mein.", "Script likh li. {left} hain."],
      missed: ["Sequel banega. Naya din poochhte hain."],
      you: ["Twist! {who} aapke jawab ka intezaar hai."],
      hang: ["Stunt double kahan hai?!", "Udaan bhar li!"],
      dizzy: ["Camera kyun ghoom raha hai?"],
      wake: ["Kya hua? Scene shuru?"],
      enough: ["Do interval ho gaye, boss. Climax ya The End?"],
      stuck: ["Hero bhi thakta hai. Bas ek dialogue likh do, picture phir chal padegi.", "Interval le liya? Ab ek chhota sa dialogue likh do."],
    },
  },
  mummy: {
    name: "Strict mummy", about: "Loves you. Will not let it go",
    says: {
      hello: ["Aa gaye? Baitho. Kya kya baaki hai, batao."],
      boop: ["Khana khaya?", "Mujhe sab dikh raha hai.", "Phone rakho, kaam karo.", "Pehle kaam, phir khel."],
      free: ["Sab ho gaya? Sach mein? Shabash.", "Toh thoda paani pi lo."],
      calm: ["{title}, {left}. Abhi se kar loge toh araam se baithoge.", "{left} hain, par aaj ka kaam kal pe mat daalo."],
      soon: ["{left} bache hain, aur {title} waise ka waisa.", "{title}! {left}! Suna ki nahi?"],
      due: ["{title}. Kitni baar bolna padega?"],
      late: ["Sharma ji ke yahan kab ka ho gaya. {title}!", "Kal kal kal. {title} kab hoga?"],
      sure: ["{title} sach mein ho gaya? Pehle dekh lo, phir haan bolo."],
      early: ["{left} pehle? Tabiyat theek hai na? Shabash!", "Dekha? Karne se ho jata hai!"],
      onTime: ["Time pe. Aise hi raha karo."],
      doneLate: ["Ho gaya. Agli baar bolna na pade."],
      added: ["Likh liya. {left} baad poochhungi.", "Theek hai. {left}. Bhoolna mat."],
      missed: ["Bola tha na? Naya din poochho unse."],
      you: ["{who} aapke jawab ka intezaar hai. Phone uthao."],
      hang: ["Neeche rakho mujhe! Abhi ke abhi!"],
      dizzy: ["Bas! Khilona nahi hoon main!"],
      wake: ["So nahi rahi thi. Aankhein band karke soch rahi thi."],
      enough: ["Do baar bola hai. Ab kar lo, ya rehne do."],
      stuck: ["Theek hai, mann nahi hai. Ek line likh do, phir aaram karo.", "Thak gaye? Paani piyo, phir ek line likh do."],
    },
  },
};

type Gaps = Partial<Record<"title" | "left" | "who" | "name", string>>;
export const fill = (line: string, gaps: Gaps) => line.replace(/\{(\w+)\}/g, (_, k: keyof Gaps) => gaps[k] ?? "");

/** One line for this moment, and not the one it said last. */
export function say(voice: Voice, moment: Moment, gaps: Gaps, random: () => number = Math.random, last = ""): string {
  const all = VOICES[voice].says[moment].map((l) => fill(l, gaps));
  const fresh = all.filter((l) => l !== last);
  const from = fresh.length ? fresh : all;
  return from[Math.floor(random() * from.length)];
}
