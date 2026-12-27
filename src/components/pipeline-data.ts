type Step = [tool: string, purpose: string, source: string];
interface Flow { name: string; example: string; result?: string; steps: Step[]; action: string; href: string }

const find: Step = ["Sarvam 105B", "Finds lines about work, who is doing it and what they are doing.", "understand/multi-draft.ts"];
const judge: Step = ["Prism", "Checks each candidate in context. A request or estimate can sound like a promise.", "understand/prism.ts"];
const review: Step = ["Kal Pakka", "Keeps the original quote beside the draft. Only a clear commitment can get a suggested date. You choose what to save.", "components/InboxView.tsx"];

export const flows: Flow[] = [
  {
    name: "Follow-up call", example: "What happens when the carpenter replies?",
    steps: [
      ["Voice Agents", "Runs the conversation with the earlier promise in context. You can also type the call.", "voice/connect.ts"],
      ["Prism + Sarvam 105B", "Prism classifies the reply. When work is blocked, 105B extracts the missing work or question.", "understand/understand.ts"],
      ["Kal Pakka", "Checks confidence, dates and opt-outs. It asks for your approval before reaching a new person.", "core/planner.ts"],
    ], action: "Open the board", href: "/board",
  },
  {
    name: "Voice note", result: "A message recorded on 23 December says “kal tak pakka”. The draft suggests 24 December, even if you upload it a week later.",
    example: "An old recording says “kal tak pakka”. Which day is kal?",
    steps: [
      ["Saaras v4", "Turns a short recording into text. Typed promises skip transcription.", "understand/transcribe.ts"],
      ["Prism + Sarvam 105B", "Identifies the fields present and extracts a draft. Some languages use a translation step first.", "understand/draft.ts"],
      ["Kal Pakka", "Works out the date from when the message was spoken. You can correct the draft.", "core/dates.ts"],
      ["Bulbul v4 Flash", "If you choose Listen before saving, reads the editable fields aloud. The preview is discarded after an edit.", "app/api/media/review/route.ts"],
    ], action: "Add a promise on the board", href: "/board",
  },
  {
    name: "Chat or PDF", result: "The first draft can show a deadline. The second stays undated because “shayad” means maybe.",
    example: "One worker says “kal pakka”. Another says “shayad kal”.",
    steps: [
      ["Document AI", "Reads lines from a screenshot or PDF. Pasted chats skip this step.", "understand/document.ts"],
      find, judge, review,
    ], action: "Try the sample chat", href: "/inbox",
  },
  {
    name: "Meeting", result: "Two speakers can produce separate drafts. Check the quotes and confirm who promised each job before saving.",
    example: "Several people discuss delivery dates in one recording.",
    steps: [
      ["Saaras batch transcription", "Turns a long recording into timestamped lines. Speaker labels help separate voices but cannot establish identity.", "understand/meeting.ts"],
      find, judge, review,
    ], action: "Open Inbox", href: "/inbox",
  },
  {
    name: "Ask Pakku", result: "The electrician needs your switch positions. The carpenter needs the wiring. That makes your decision the first step for two waiting tasks.",
    example: "Mere saare kaam mein sabse bada blocker kaun hai?",
    steps: [
      ["Saaras", "Transcribes a spoken question for review. You can also type it.", "app/api/pakku/route.ts"],
      ["Sarvam 105B", "Classifies the question using its text and previous topic. Quick questions skip this call.", "app/api/pakku/route.ts"],
      ["Kal Pakka", "Counts the open tasks waiting on each person, including indirect dependencies. It shows ties and links to the related work.", "core/board-questions.ts"],
      ["Bulbul", "On request, reads the answer after the server checks it against the board again.", "app/api/pakku/speak/route.ts"],
    ], action: "Ask Pakku", href: "/board#ask-pakku",
  },
  {
    name: "Plan my day", result: "The plan can suggest answering a question before chasing a delivery. It leaves the decision to you.",
    example: "Three jobs are waiting. Which one should I handle first?",
    steps: [
      ["Kal Pakka", "Uses deadlines, dependencies and contact limits to decide which actions are allowed.", "core/planner.ts"],
      ["Managed Agents", "The hosted teammate reads board context and proposes a plan with drafts.", "understand/teammate.ts"],
      ["Kal Pakka", "Checks the plan against the board. You review the drafts before acting.", "db/teammate.ts"],
    ], action: "Open the board", href: "/board",
  },
  {
    name: "Search promises", result: "An answer can point to the original “Wiring nahi hui” message. Check the source before assuming the switches caused the delay.",
    example: "What did the carpenter say about the switches?",
    steps: [
      ["Token Factory embeddings", "Represents the question and board entries as vectors so similar meanings can match.", "understand/embed.ts"],
      ["Kal Pakka", "Ranks matching quotes from this board. Word search works without embeddings.", "core/search.ts"],
      ["Sarvam 105B", "Can summarise matching quotes. The app drops answers without valid citations or with unsupported numbers.", "db/memory-search.ts"],
    ], action: "Search the board", href: "/memory",
  },
  {
    name: "Share an answer", result: "For “Sink ke paas mat lagana”, check that the translation still says to keep the switches away from the sink before sharing.",
    example: "You want the electrician to hear where the switches should go.",
    steps: [
      ["Dictate", "Turns your spoken answer into editable text. You can type instead.", "understand/dictate.ts"],
      ["Sarvam Translate", "Translates approved text and offers a translation back for checking.", "db/handover.ts"],
      ["Bulbul", "Can read the approved message aloud in a supported language.", "voice/tts.ts"],
      ["Document translation", "For a translated page, the app prepares a document and requests a translated copy.", "understand/translate-document.ts"],
      ["Content Studio", "For a short clip, dubbing is a separate option that requires consent.", "app/api/media/dub/route.ts"],
    ], action: "Open the board", href: "/board",
  },
];
