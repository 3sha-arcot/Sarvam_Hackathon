import { Icon } from "./icons";
import { Mug } from "./Mug";

/** The phone line: a rented number that Sarvam's voice agent answers. See "The phone line" in agent/README.md. SARVAM_OFF=phone hides it. */
const SHOWN = "080 6427 8976", DIAL = "tel:+918064278976";

/** On the home page. The person rings Kal Pakka, so it works on any phone and needs nothing from us. */
export const PhonePanel = () => (
  <section aria-labelledby="phone-line" className="panel panel-cream">
    <div className="wide flex flex-wrap items-center justify-center gap-x-16 gap-y-8">
      <Mug bare who="carp" className="mb-16 w-44!" />
      <div className="max-w-lg">
        <h2 id="phone-line" className="title">Call Kal Pakka from your phone</h2>
        <p className="mt-5 text-lg leading-snug">You play the carpenter. It asks in Hindi when the kitchen cabinets will be ready, so bring a good excuse.</p>
        <a href={DIAL} className="button mt-7 min-h-14 px-7 text-lg"><Icon name="phone" /><bdi>{SHOWN}</bdi></a>
        <p className="mt-5 text-sm text-soft">It’s an AI, and calls last up to 2 minutes. Sarvam records the call and your number. Your board won’t change.</p>
      </div>
    </div>
  </section>
);
