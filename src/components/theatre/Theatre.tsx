"use client";
/* eslint-disable @next/next/no-img-element -- these are parts of a puppet, sized by the stage and moved every frame */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { CopyKey } from "../copy";
import { DangalSign } from "../DangalDoor";
import { Icon } from "../icons";
import { Label, T, useWords } from "../Locale";
import { StartOwn } from "../StartOwn";
import { useStill } from "../use-look";
import { perform, type Show } from "./perform";
import "./theatre.css";

const Pic = ({ n, className }: { n: string; className?: string }) => <img src={`/theatre/${n}.webp`} alt="" className={className} draggable={false} />;
const STEPS: CopyKey[] = ["thStart", "carpenter", "electrician", "thString", "you", "thAnswer", "thDay"];
const CAPS: [title: CopyKey, text: CopyKey][] = [["thA", "thAt"], ["thB", "thBt"], ["thC", "thCt"]];
const ENDS: [title: CopyKey, text: CopyKey][] = [["thE", "thEt"], ["thF", "thFt"]];

/** A puppet made of parts, with a copy underneath that is only its shadow. */
function Puppet({ n }: { n: "carp" | "elec" }) {
  const parts = (sh: string) => <>
    <div className="s arm out"><Pic n={`${n}-arm${sh}`} /></div>
    <div className="s bod"><Pic n={`${n}-body${sh}`} /></div>
    <div className="s arm in"><Pic n={`${n}-point${sh}`} /></div>
  </>;
  return (
    <div className={`pup t-${n}`}>
      <div className="shd">{parts("-sh")}<div className="s head"><Pic n={`${n}-head-sh`} /></div></div>
      {parts("")}
      <div className="s head face">
        <Pic n={`${n}-head`} /><Pic n={`${n}-head-talk`} className="tk" />
        <i className="eye"><Pic n="pupil" /></i><i className="eye r"><Pic n="pupil" /></i>
        <Pic n={`${n}-head-blink`} className="bk" /><Pic n={`${n}-head-joy`} className="jy" />
      </div>
    </div>
  );
}

const Tag = ({ children }: { children: ReactNode }) => <div className="s tag"><Pic n="tag" /><span>{children}</span></div>;

/**
 * The kitchen story as a puppet show. Two puppets blame each other, and scrolling follows the string up to the hand that holds it: yours.
 * The words are ordinary headings, the same story stands below as plain text, and with less motion only that text is shown.
 */
export function Theatre({ own }: { own: boolean }) {
  const stage = useRef<HTMLElement>(null), show = useRef<Show>(null);
  const [step, setStep] = useState(0), [playing, setPlaying] = useState(false);
  const calm = useStill(), router = useRouter(), { t } = useWords();
  useEffect(() => {
    const running = perform(stage.current!, calm, { step: setStep, playing: setPlaying });
    show.current = running;
    return () => running.end();
  }, [calm]);
  const last = step === STEPS.length - 1;
  return (
    <section ref={stage} aria-labelledby="title" className="theatre">
      <noscript><style>{".theatre .t-story{height:auto}.theatre .t-pin{position:relative}.theatre .t-ctl,.theatre .t-hint{display:none}.theatre .t-chain{position:static;width:auto;height:auto;clip-path:none;padding:3rem 1rem;text-align:center}"}</style></noscript>
      <div className="t-story">
        <div className="t-pin">
          <div className="t-scene" aria-hidden="true">
            <div className="world t-back">
              <div className="t-room"><Pic n="room" className="s" /><Pic n="lit" className="s t-lit" /></div>
              <div className="s t-gap"><span>kab?</span></div>
              <Pic n="cab" className="s t-cab" />
              <div className="s t-plate"><Pic n="plate" /><Pic n="plate-on" className="on" /></div>
              <div className="t-lamp"><div className="s sw"><i /><Pic n="lamp" /><Pic n="lamp-on" className="on" /></div></div>
              <div className="s t-glow" /><div className="t-shade" />
              <Pic n="a3" className="s arch t-a3" /><Pic n="a2" className="s arch t-a2" /><Pic n="a1" className="s arch t-a1" />
              <Pic n="drape" className="s drape t-d1" /><Pic n="drape" className="s drape t-d2" />
              <div className="s t-wall" /><div className="s t-trim" /><div className="s t-toran" />
              <Pic n="rose" className="s t-rose" />
            </div>
            <svg className="t-strings"><path className="t-shs" /><path className="t-str" /><path className="t-red" /></svg>
            <div className="world t-front">
              <Puppet n="carp" /><Puppet n="elec" />
              <Tag>“Haan haan, ho jayega.”</Tag><Tag>“Jaldi hi kar denge.”</Tag><Tag>“Tension mat lijiye.”</Tag>
              <div className="s t-slip">Fridge ke paas, do switch</div>
              <div className="s t-pakku"><Pic n="pakku" /><Pic n="pakku-blink" className="bl" /><Pic n="pakku-up" className="up" /><b>kab?</b></div>
              <Pic n="hand" className="s t-hand" />
              <div className="s t-sign"><Pic n="sign" /><p className="y"><span>Asli kal:</span><b>Aap</b></p></div>
              <Pic n="plant" className="s plant t-p1" /><Pic n="plant" className="s plant t-p2" />
            </div>
            <div className="t-spot" />
            <p className="bub l t-b1"><span>“Wiring hi nahi hui, main kaise lagaun?”</span></p>
            <p className="bub r t-b2"><span>“Switch kahan lagane hain, kisi ne bataya hi nahi.”</span></p>
            <p className="bub r t-b3"><span>“Achha, theek hai. Parso tak kar dunga.”</span></p>
            <div className="t-veil"><i /><i /></div>
            <div className="t-apron"><i className="diya" /><i className="diya" /><i className="diya" /><i className="diya" /></div>
          </div>

          <DangalSign away={step > 0} />
          <div className="cap t-top">
            <h1 id="title" className="y"><T k="heroTitle" /></h1>
            <p><T k="heroText" /></p>
            <div className="row">
              <Link href="/board" className="go"><span><Label name="story" /></span><Icon name="arrow" className="i flips" /></Link>
              {own && <StartOwn />}
            </div>
          </div>
          {CAPS.map(([a, b]) => <div key={a} className="cap" aria-hidden="true"><p className="y h"><T k={a} /></p><p><T k={b} /></p></div>)}
          <div className="cap"><p className="y h"><T k="thD" /></p><div className="row"><button className="go" onClick={() => show.current?.answer()}>Fridge ke paas, do switch</button></div></div>
          {ENDS.map(([a, b]) => <div key={a} className="cap" aria-hidden="true"><p className="y h"><T k={a} /></p><p><T k={b} /></p>{b === "thFt" && <small><T k="thJump" /></small>}</div>)}

          <div className="t-ctl" role="group" aria-label={t("thMove")}>
            <button className="t-prev" aria-label={t("thBack")} disabled={step === 0} onClick={() => show.current?.go(step - 1)}><Icon name="arrow" className="i back" /></button>
            <ol className="t-beads">
              {STEPS.map((k, i) => <li key={k}><button aria-label={t(k)} aria-current={i === step ? "step" : undefined} className={i < step ? "past" : ""} onClick={() => show.current?.go(i)}><i /><span><T k={k} /></span></button></li>)}
            </ol>
            <button className="t-next" onClick={() => (last ? router.push("/board") : show.current?.go(step + 1))}><span><T k={last ? "thBoard" : "thNext"} /></span><Icon name="arrow" className="i flips" /></button>
            <button className="t-play" onClick={() => show.current?.play()}><Icon name={playing ? "pause" : "play"} className="i" /><span><T k={playing ? "thPause" : "thPlay"} /></span></button>
            <button className="t-skip" onClick={() => { const rest = document.getElementById("rest"); if (rest) show.current?.skip(rest); }}><T k="thSkip" /></button>
          </div>
          <p className="t-hint" aria-hidden="true"><T k="thPull" /></p>
        </div>
      </div>

      <div className="t-chain">
        <h2 className="y"><T k="thWho" /></h2>
        <ol>
          <li style={{ "--c": "#e07f1f" } as CSSProperties}><h3 className="y"><T k="carpenter" /></h3><p>“Wiring hi nahi hui, main kaise lagaun?”</p><small><T k="thWaitE" /></small></li>
          <li style={{ "--c": "#3f86c4" } as CSSProperties}><h3 className="y"><T k="electrician" /></h3><p>“Switch kahan lagane hain, kisi ne bataya hi nahi.”</p><small><T k="thWaitY" /></small></li>
          <li className="you"><h3 className="y"><span>Asli kal: aap</span></h3><p>“Fridge ke paas, do switch”</p><small><T k="thDone" /></small></li>
        </ol>
      </div>
    </section>
  );
}
