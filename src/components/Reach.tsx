import Link from "next/link";
import { DateLeaf } from "./Leaf";
import { T } from "./Locale";

/** How it gets to someone who isn't in the room. The message is the one the app writes, for the sample carpenter. */
export function Reach({ telegram }: { telegram: boolean }) {
  return (
    <section aria-labelledby="reach" className="mx-auto w-full max-w-[88rem] px-4 pt-24 sm:px-6 lg:px-10 lg:pt-36">
      <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className={`flex max-w-xl flex-col gap-4 max-lg:order-2 ${telegram ? "lg:row-span-2" : ""}`}>
          <figure className="ms-auto w-fit max-w-[92%]">
            <blockquote lang="hi-Latn" dir="ltr" className="rounded-[14px_4px_14px_14px] bg-foreground px-5 pt-4 pb-3 text-lg leading-snug text-on-ink">
              Namaste Carpenter ji, “Kitchen cabinets” ke baare mein ek chhota sawaal. Yahan jawab dein, likhkar ya bolkar: <span className="inline-block opacity-80">kal-pakka.vercel.app/r/…</span>
            </blockquote>
            <figcaption className="mt-1.5 text-end text-sm text-soft"><T k="reachYou" /></figcaption>
          </figure>
          <figure className="w-fit max-w-[92%]">
            <blockquote lang="hi-Latn" dir="ltr" className="sheet px-5 pt-4 pb-3 text-2xl leading-tight font-bold">“Somvaar tak pakka ho jayega”</blockquote>
            <figcaption className="mt-1.5 text-sm text-soft"><T k="reachThem" /></figcaption>
          </figure>
          <div className="mt-2 flex items-center gap-5 border-t-[3px] border-thread pt-6">
            <DateLeaf date="2027-01-04" className="shrink-0 text-[1.5rem]!" />
            <p className="max-w-xs text-lg leading-snug font-semibold"><T k="reachCheck" /></p>
          </div>
        </div>
        <div className="max-w-lg self-end">
          <h2 id="reach" className="title"><T k="reachTitle" /></h2>
          <p className="mt-5 text-lg leading-snug"><T k="reachText" /></p>
          <p className="mt-3 text-sm text-soft"><T k="reachNote" /></p>
        </div>
        {telegram && (
          <div className="max-w-lg self-start border-t border-line pt-6 max-lg:order-3">
            <h3 className="headline text-2xl"><T k="reachBot" /></h3>
            <p className="mt-2 text-lg leading-snug"><T k="reachBotText" /></p>
            <Link href="/help" className="link mt-2 inline-block py-1 font-semibold"><T k="reachBotGo" /></Link>
          </div>
        )}
      </div>
    </section>
  );
}
