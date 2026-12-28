import Link from "next/link";
import { Icon } from "./icons";
import { PuppetPakku } from "./Mug";

/** Ways in to Bahana Dangal, where six AI excuse-makers call our agent at once. The show itself is at /dangal. */
const Name = () => <>Bahana Dangal</>;
const Line = () => <>Six AI excuse-makers try to break our agent, all at once. Then you invent one.</>;
const Go = () => <>Dangal shuru karo</>;

/** A board hung on the stage, so it's there when the page opens. It goes away while the story plays. */
export const DangalSign = ({ away }: { away: boolean }) => (
  <Link href="/dangal" className={`t-dangal ${away ? "away" : ""}`}>
    <b><Name /></b><span className="t-dangal-go"><span><Go /></span><Icon name="arrow" className="i flips" /></span>
  </Link>
);

const Ringing = () => <span className="ringing">{[0, 1, 2].map((n) => <i key={n}><Icon name="phone" /></i>)}</span>;

/** The first thing after the story: Pakku, and six calls coming in. */
export const DangalPanel = () => (
  <section aria-labelledby="dangal" className="panel panel-gold text-center">
    <div className="wide flex flex-col items-center">
      <h2 id="dangal" className="title"><Name /></h2>
      <p className="mt-4 max-w-xl text-lg leading-snug font-semibold"><Line /></p>
      <div aria-hidden className="ring-of-calls"><Ringing /><PuppetPakku mood="-nervous" word="kab?" /><Ringing /></div>
      <Link href="/dangal" className="button-line min-h-14 px-7 text-lg"><span><Go /></span><Icon name="arrow" className="flips" /></Link>
    </div>
  </section>
);

/** Beside the title of the Bahana Challenge. */
export const DangalCard = () => (
  <Link href="/dangal" className="dangal-card group">
    <PuppetPakku mood="-nervous" word="kab?" className="w-16! sm:w-26!" />
    <span className="min-w-0 flex-1">
      <span className="headline block text-2xl leading-tight"><Name /></span>
      <span className="mt-1 block leading-snug"><Line /></span>
      <span className="mt-2 flex items-center gap-2 font-bold"><span className="underline underline-offset-4"><Go /></span><Icon name="arrow" size={18} className="flips shrink-0 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" /></span>
    </span>
  </Link>
);
