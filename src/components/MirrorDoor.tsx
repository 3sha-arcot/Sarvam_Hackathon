import Link from "next/link";
import { Icon } from "./icons";
import { Leaf } from "./Leaf";

/** Ways in to Khud Ko Call, where you phone yourself and an AI copy of your voice picks up. The call itself is at /mirror. */
const Name = () => <span lang="hi-Latn">Khud ko call karo</span>;

/** On the red page: the delay is you, so you're the next person to call. */
export const MirrorButton = () => (
  <Link href="/mirror" className="button-line"><Icon name="phone" /><Name /></Link>
);

/** On the home page. */
export const MirrorPanel = () => (
  <section aria-labelledby="mirror" className="panel panel-cream">
    <div className="wide flex flex-wrap items-center justify-center gap-x-16 gap-y-10">
      <Leaf big look="you" top="ASLI KAL" middle="AAP" className="-rotate-3" />
      <div className="max-w-lg">
        <h2 id="mirror" className="title"><Name /></h2>
        <p className="mt-5 text-lg leading-snug">Phone yourself about the thing you keep putting off. An AI copy of your own voice picks up.</p>
        <Link href="/mirror" className="button mt-7 min-h-14 px-7 text-lg"><Icon name="phone" /><Name /></Link>
      </div>
    </div>
  </section>
);
