// The few fixed lines of a call in each language. Code writes them, so the agent always says it is an AI first.
// Nobody who grew up with these languages has checked them yet. docs/enhancements/PRODUCT_EVIDENCE.md keeps track.
import type { Lang } from "../contracts/extras.ts";

interface Lines {
  greeting: string; when: string; thanks: string;
  /** What someone could answer, for a visitor who plays the other person: a clear day, then "don't call me again". */
  day: string; stop: string;
}
/** Hindi isn't here: agent/prompt.ts has the tested script. */
export const CALL_WORDS: Record<Exclude<Lang, "hi-IN">, Lines> = {
  "en-IN": {
    greeting: "Hello, I'm {name}'s AI assistant. This call is being recorded. Can we talk for a minute?",
    when: "By which day will {task} be ready?", thanks: "All right. Thank you.",
    day: "It will definitely be done by Wednesday.", stop: "Please don't call me again.",
  },
  "kn-IN": {
    greeting: "ನಮಸ್ಕಾರ, ನಾನು {name} ಅವರ AI ಸಹಾಯಕಿ. ಈ ಕರೆ ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ. ಒಂದು ನಿಮಿಷ ಮಾತನಾಡಬಹುದೇ?",
    when: "{task} ಯಾವ ದಿನ ಮುಗಿಯುತ್ತದೆ?", thanks: "ಸರಿ. ಧನ್ಯವಾದಗಳು.",
    day: "ಬುಧವಾರದೊಳಗೆ ಖಂಡಿತ ಮುಗಿಸುತ್ತೇನೆ.", stop: "ದಯವಿಟ್ಟು ಇನ್ನು ಮುಂದೆ ಫೋನ್ ಮಾಡಬೇಡಿ.",
  },
  "ta-IN": {
    greeting: "வணக்கம், நான் {name} அவர்களின் AI உதவியாளர். இந்த அழைப்பு பதிவு செய்யப்படுகிறது. ஒரு நிமிடம் பேசலாமா?",
    when: "{task} எந்த நாளில் முடியும்?", thanks: "சரி. நன்றி.",
    day: "புதன்கிழமைக்குள் கண்டிப்பாக முடித்துவிடுவேன்.", stop: "இனி போன் பண்ணாதீங்க.",
  },
  "te-IN": {
    greeting: "నమస్కారం, నేను {name} గారి AI సహాయకురాలిని. ఈ కాల్ రికార్డ్ అవుతోంది. ఒక నిమిషం మాట్లాడవచ్చా?",
    when: "{task} ఏ రోజుకు పూర్తవుతుంది?", thanks: "సరే. ధన్యవాదాలు.",
    day: "బుధవారం లోపు తప్పకుండా పూర్తి చేస్తాను.", stop: "దయచేసి మళ్ళీ ఫోన్ చేయవద్దు.",
  },
  "mr-IN": {
    greeting: "नमस्कार, मी {name} यांची AI सहाय्यक आहे. हा कॉल रेकॉर्ड होत आहे. एक मिनिट बोलू शकतो का?",
    when: "{task} कोणत्या दिवशी पूर्ण होईल?", thanks: "ठीक आहे. धन्यवाद.",
    day: "बुधवारपर्यंत नक्की पूर्ण करतो.", stop: "कृपया पुन्हा फोन करू नका.",
  },
  "pa-IN": {
    greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ {name} ਜੀ ਦੀ AI ਸਹਾਇਕ ਹਾਂ। ਇਹ ਕਾਲ ਰਿਕਾਰਡ ਹੋ ਰਹੀ ਹੈ। ਕੀ ਇੱਕ ਮਿੰਟ ਗੱਲ ਹੋ ਸਕਦੀ ਹੈ?",
    when: "{task} ਕਿਸ ਦਿਨ ਤੱਕ ਹੋ ਜਾਵੇਗਾ?", thanks: "ਠੀਕ ਹੈ। ਧੰਨਵਾਦ।",
    day: "ਬੁੱਧਵਾਰ ਤੱਕ ਪੱਕਾ ਹੋ ਜਾਵੇਗਾ।", stop: "ਕਿਰਪਾ ਕਰਕੇ ਮੈਨੂੰ ਫ਼ੋਨ ਨਾ ਕਰੋ।",
  },
  "bn-IN": {
    greeting: "নমস্কার, আমি {name}-এর AI সহকারী। এই কলটি রেকর্ড হচ্ছে। এক মিনিট কথা বলা যাবে?",
    when: "{task} কোন দিনের মধ্যে হয়ে যাবে?", thanks: "ঠিক আছে। ধন্যবাদ।",
    day: "বুধবারের মধ্যে অবশ্যই শেষ করব।", stop: "দয়া করে আর ফোন করবেন না।",
  },
  "gu-IN": {
    greeting: "નમસ્તે, હું {name}ની AI સહાયક છું. આ કૉલ રેકોર્ડ થઈ રહ્યો છે. એક મિનિટ વાત થઈ શકે?",
    when: "{task} કયા દિવસ સુધીમાં થઈ જશે?", thanks: "સારું. આભાર.",
    day: "બુધવાર સુધીમાં ચોક્કસ પૂરું કરીશ.", stop: "મહેરબાની કરીને હવે ફોન ના કરો.",
  },
  "ml-IN": {
    greeting: "നമസ്കാരം, ഞാൻ {name}-ന്റെ AI സഹായിയാണ്. ഈ കോൾ റെക്കോർഡ് ചെയ്യുന്നുണ്ട്. ഒരു മിനിറ്റ് സംസാരിക്കാമോ?",
    when: "{task} ഏത് ദിവസം തീരും?", thanks: "ശരി. നന്ദി.",
    day: "ബുധനാഴ്ചയ്ക്കകം ഉറപ്പായും തീർക്കാം.", stop: "ദയവായി ഇനി വിളിക്കരുത്.",
  },
  "od-IN": {
    greeting: "ନମସ୍କାର, ମୁଁ {name}ଙ୍କ AI ସହାୟିକା। ଏହି କଲ୍ ରେକର୍ଡ ହେଉଛି। ଗୋଟିଏ ମିନିଟ୍ କଥା ହୋଇପାରିବ କି?",
    when: "{task} କେଉଁ ଦିନ ସୁଦ୍ଧା ହୋଇଯିବ?", thanks: "ଠିକ୍ ଅଛି। ଧନ୍ୟବାଦ।",
    day: "ବୁଧବାର ସୁଦ୍ଧା ନିଶ୍ଚୟ ହୋଇଯିବ।", stop: "ଦୟାକରି ଆଉ ଫୋନ୍ କରନ୍ତୁ ନାହିଁ।",
  },
};
export const toAnswer = (lang: Exclude<Lang, "hi-IN">) => [[CALL_WORDS[lang].day], [CALL_WORDS[lang].stop]];
export const callLine = (lang: Exclude<Lang, "hi-IN">, line: keyof Lines, v: { name: string; task: string }) =>
  CALL_WORDS[lang][line].replace("{name}", v.name).replace("{task}", v.task);

// "Don't call me", said plainly. Models read these too. This list makes sure one of them can't be missed.
const STOP = /(don'?t|do not|never|stop) (ever )?(call|phone|ring)|(phone|call|fon)( \w+)? (mat|na) (kar|kij)|(फ़ोन|फोन|कॉल|काल)( \S+)? (मत|नका|करू नका|ना)|(फोन|कॉल) करू नक|(ಫೋನ್|ಕಾಲ್|ಕರೆ)( \S+)? ಮಾಡಬೇಡಿ|(ಫೋನ್|ಕಾಲ್|ಕರೆ)( \S+)? ಮಾಡಬೇಡ|(போன்|கால்|அழைப்பு)( \S+)? (பண்ணாதீங்க|செய்யாதீர்கள்|பண்ண வேண்டாம்|செய்ய வேண்டாம்)|அழைக்க ?வேண்டாம்|அழைக்காதீ|(ఫోన్|కాల్)( \S+)? (చేయవద్దు|చేయొద్దు|చెయ్యొద్దు)|(ਫ਼ੋਨ|ਫੋਨ|ਕਾਲ)( \S+)? (ਨਾ|ਮਤ) ਕਰ|(ফোন|কল)( \S+)? করবেন না|(ફોન|કૉલ|કોલ)( \S+)? (ના કર|ન કર|કરશો ન)|(ഫോൺ|കോൾ)( \S+)? (ചെയ്യരുത്|ചെയ്യണ്ട|വിളിക്കരുത്)|വിളിക്കരുത്|(ଫୋନ୍|କଲ୍|ଫୋନ)( \S+)? କରନ୍ତୁ ?ନାହିଁ/iu;
export const asksToStop = (text: string) => STOP.test(text);
