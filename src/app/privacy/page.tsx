import type { Metadata } from "next";
import { LocaleFrame } from "@/components/Locale";
import { Footer, TopBar } from "@/components/Shell";

export const metadata: Metadata = { title: "Privacy", description: "What Kal Pakka keeps, why, and how to delete it." };

// Written out here: a value imported from a browser file can't be read on the server.
const ISSUES = "https://github.com/3sha-arcot/Sarvam_Hackathon/issues";

// Keep this true. If what is stored or sent changes, change this page in the same pull request.
const PARTS: [string, string[]][] = [
  ["Without signing in", [
    "Your board is tied to a cookie in this browser. It is deleted after two days, or at once with Delete everything in Settings.",
    "To stop one visitor using up everyone’s daily limits, we keep a scrambled form of your network address with the count of what was used, never your words.",
  ]],
  ["If you sign in with Google", [
    "Our sign-in service, Supabase, receives your name and email address from Google. We don’t ask for your contacts, files or anything else in your Google account.",
    "We keep your board and your calendar pet until you delete them.",
  ]],
  ["If you connect Telegram", [
    "We keep your chat’s ID, so the bot can read what you send it and remind you. Voice notes go to Sarvam to be written down.",
    "Send /stop to the bot to disconnect the chat.",
  ]],
  ["If you answer someone’s link", [
    "What you type, or approve after speaking, is shown to the person who sent you the link and kept on their board. Recorded sound goes to Sarvam only when you press the button that sends it.",
  ]],
  ["If you call yourself", [
    "Your voice is copied only after you read a permission sentence aloud, and only for that call. Copy your own voice, nobody else’s.",
    "The clip stays in the open tab and is sent to Sarvam with each line. We don’t save it, and we never ask Sarvam to save a voice. What you say is sent to Sarvam to be written down and answered.",
  ]],
  ["If you ring our phone line", [
    "Sarvam runs the line. It records the call, writes down what you say, and shows us that with your phone number. None of it goes on a board.",
  ]],
  ["Who else sees it", [
    "Words, sound and files go to Sarvam only when you use a feature that needs it. The board is stored with Supabase, the site runs on Vercel, and bot messages pass through Telegram.",
    "We don’t sell your data or show adverts. We can delete our copy, but not what those services keep.",
  ]],
  ["Deleting it", [
    "Delete my account, in Settings, removes your account, your board and your Google name and email from our database and sign-in service. The counts of what was used stay, with no words in them.",
  ]],
];

export default function Page() {
  return (
    <LocaleFrame>
      <TopBar />
      <main id="page" tabIndex={-1} lang="en" dir="ltr" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-4 py-8 outline-none sm:px-6">
        <h1 className="title">Privacy</h1>
        <p>Kal Pakka is built by a team of four for the Sarvam Year-End Hackathon. Please don’t put private papers or other people’s sensitive details into it.</p>
        {PARTS.map(([name, lines]) => (
          <section key={name} className="flex flex-col gap-2">
            <h2 className="headline text-xl">{name}</h2>
            {lines.map((line) => <p key={line}>{line}</p>)}
          </section>
        ))}
        <p>Questions, or want something removed? <a className="link" href={ISSUES}>Open an issue on our code page</a>, without private details.</p>
      </main>
      <Footer />
    </LocaleFrame>
  );
}
