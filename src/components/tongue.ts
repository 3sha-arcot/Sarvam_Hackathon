// Says the app's sentences in the chosen language. The English in the code is the key, so nobody has to invent names for
// 1,400 sentences, and a sentence that isn't in the list stays as it was: that is how people's own words are left alone.
// The lists are in ./translations/, written by scripts/words/translate.mjs.
export type Words = Record<string, string>;
export type Say = (text: string) => string | null;

const letters = (s: string) => s.replace(/\{\d\}|[^\p{L}]/gu, "").length;
/** A pattern of only small words, such as "{0} and {1}", fits almost anything. It's used only inside another sentence. */
const SMALL = /(?<!\{)\b(?!(?:a|an|the|and|or|of|in|on|at|to|by|for|with|is|are|was|after|before|from|as|it|not|s)\b)[A-Za-z]{2,}/i;
const JOINED = /[.?!][”"’)]? \S/;
const DATE = /^(?:([A-Z][a-z]+),? )?(\d{1,2}) ([A-Z][a-z]{2,8})(?:,? (\d{4}))?(?: (\d{2}:\d{2}))?$/;
const isolate = (s: string) => `\u2068${s}\u2069`;

/** Turns one language's list into a function. `rtl` keeps names and numbers from jumping around inside a line. */
export function speaker(words: Words, rtl = false): Say {
  const patterns = Object.entries(words).filter(([en]) => /\{\d\}/.test(en) && letters(en) > 1).map(([en, to]) => {
    const order: number[] = [];
    const source = en.split(/(\{\d\})/).map((p) => {
      if (!/^\{\d\}$/.test(p)) return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      order.push(Number(p[1]));
      return "(.+?)";
    }).join("");
    return { re: new RegExp(`^${source}$`), order, to, sure: letters(en), loose: !SMALL.test(en) };
  }).sort((a, b) => b.sure - a.sure);
  const word = (w: string) => words[w] ?? words[w[0].toUpperCase() + w.slice(1)] ?? null;
  const known = new Map<string, string | null>();

  /** One entry in the list, or a date, or a sentence with changing parts. */
  function entry(text: string, inside: boolean, deep: number, strict = false): string | null {
    const hit = word(text);
    if (hit) return hit;
    const date = text.match(DATE);
    if (date && words[date[3]]) return [date[1] && (words[date[1]] ?? date[1]), date[2], words[date[3]], date[4], date[5]].filter(Boolean).join(" ");
    const day = text.match(/^([A-Z][a-z]{2}),? (\d{1,2})$/);
    if (day && words[day[1]]) return `${words[day[1]]} ${day[2]}`;
    if (deep > 4) return null;
    for (const p of patterns) {
      if (p.loose && (!inside || text.length > 60)) continue;
      const m = text.match(p.re);
      if (strict && m?.slice(1).some((v) => JOINED.test(v))) continue;
      if (m) return p.to.replace(/\{(\d)\}/g, (_, n: string) => {
        const value = m[p.order.indexOf(Number(n)) + 1] ?? "", said = look(value, true, deep + 1) ?? value;
        return rtl ? isolate(said) : said;
      });
    }
    return null;
  }

  function look(text: string, inside: boolean, deep: number): string | null {
    if (word(text)) return word(text);
    if (deep > 4) return null;
    // A paragraph the app joined from several entries, some of them two sentences long. It takes the longest one that fits each time,
    // and a gap never holds the end of one sentence and the start of the next.
    const s = text.split(/(?<=[.?!][”"’)]?) (?=\S)/u), said: string[] = [];
    let missed = s.length < 2;
    for (let i = 0; s.length > 1 && i < s.length;) {
      let to = s.length - (i ? 0 : 1), now: string | null = null;
      for (; to > i + 1; to--) { const part = s.slice(i, to).join(" "); if ((now = word(part) ?? entry(part, inside, deep + 1, true))) break; }
      now ??= look(s[i], inside, deep + 1);
      if (!now) missed = true;
      said.push(now ?? s[i]);
      i = now ? to : i + 1;
    }
    if (!missed) return said.join(" ");
    const one = entry(text, inside, deep);
    if (one) return one;
    // The same words inside quotation marks, with other punctuation around them, or as one part of a line with dots.
    const wrapped = text.match(/^([“"‘(•·:,\s]*)(.*?)([”"’):.…,!·\s]*)$/u);
    if (wrapped && wrapped[2] && wrapped[2] !== text) {
      const core = look(wrapped[2], inside, deep + 1);
      if (core) return wrapped[1] + core + wrapped[3];
    }
    if (s.length > 1 && said.some((x) => !s.includes(x))) return said.join(" ");
    const note = text.match(/^(.+) (\([^()]*\))$/); // "Record (27s)"
    if (note) { const core = look(note[1], inside, deep + 1); if (core) return `${core} ${look(note[2], inside, deep + 1) ?? note[2]}`; }
    if (inside && text.startsWith("The ")) return look(`the ${text.slice(4)}`, true, deep + 1);
    for (const mark of inside ? [" · ", ", "] : [" · "]) { // inside a sentence, a list of names too
      const parts = text.split(mark);
      if (parts.length < 2) continue;
      const all = parts.map((p) => look(p, true, deep + 1));
      if (all.some(Boolean)) return all.map((x, i) => x ?? parts[i]).join(mark);
    }
    return null;
  }
  return (text) => {
    const core = text.replace(/\s+/g, " ").trim();
    if (!/\p{L}{2}/u.test(core)) return null;
    if (!known.has(core)) {
      if (known.size > 4000) known.clear();
      known.set(core, look(core, false, 0));
    }
    const said = known.get(core);
    return said ? text.match(/^\s*/)![0] + said + text.match(/\s*$/)![0] : null;
  };
}

const READ_ALOUD = ["aria-label", "aria-description", "title", "placeholder", "alt"];
const LEAVE = "script,style,noscript,textarea,code,[translate=no]";
const TEXT = 3, COMMENT = 8;

/**
 * Keeps a page in one language. It changes the words inside React's own text, and never adds or removes anything,
 * so React can go on updating it. When React writes something new, that is the new original.
 */
export function follow(root: Element, lang: string, dir: string, say: Say): () => void {
  const texts = new WeakMap<Node, { was: string; now: string }>();
  const labels = new WeakMap<Element, Map<string, { was: string; now: string }>>();
  const hosts = new Map<Element, { lang: string; dir: string | null }>();
  const was = (n: Node) => { const t = texts.get(n); return t && t.now === n.nodeValue ? t.was : n.nodeValue ?? ""; };
  const write = (n: Node, before: string, now: string) => { texts.set(n, { was: before, now }); if (n.nodeValue !== now) n.nodeValue = now; };

  function run(nodes: Node[], parent: Element) {
    const before = nodes.map(was), said = say(before.join(""));
    const each = said === null && nodes.length > 1 ? before.map(say) : []; // or two sentences that only happen to stand together
    nodes.forEach((n, i) => write(n, before[i], said === null ? each[i] ?? before[i] : i ? "" : said));
    if (said === null && !each.some(Boolean)) return;
    const host = parent.closest("[lang]"); // it was marked as English, or as Hindi in Roman letters
    if (host && root.contains(host) && host.getAttribute("lang") !== lang) {
      if (!hosts.has(host)) hosts.set(host, { lang: host.getAttribute("lang")!, dir: host.getAttribute("dir") });
      host.setAttribute("lang", lang);
      if (host.hasAttribute("dir")) host.setAttribute("dir", dir);
    }
  }
  function children(el: Element) {
    let nodes: Node[] = [];
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === TEXT) nodes.push(c);
      else if (c.nodeType !== COMMENT) { if (nodes.length) run(nodes, el); nodes = []; } // React puts comments between pieces of one line
    }
    if (nodes.length) run(nodes, el);
  }
  function label(el: Element) {
    for (const name of READ_ALOUD) {
      const now = el.getAttribute(name);
      if (now === null) continue;
      const kept = labels.get(el) ?? labels.set(el, new Map()).get(el)!, old = kept.get(name);
      const before = old?.now === now ? old.was : now, said = say(before) ?? before;
      kept.set(name, { was: before, now: said });
      if (said !== now) el.setAttribute(name, said);
    }
  }
  function all(el: Element) {
    if (el.closest(LEAVE)) return;
    for (const e of [el, ...el.querySelectorAll("*")]) if (!e.closest(LEAVE)) { children(e); label(e); } else if (e.matches("textarea:not([translate=no] *)")) label(e); // its example, never what you typed
  }
  const watch = new MutationObserver((changes) => {
    const own = new Set<Element>(), whole = new Set<Element>();
    for (const c of changes) {
      if (c.type === "attributes") { const el = c.target as Element; if (!el.closest(LEAVE) || el.matches("textarea")) label(el); continue; }
      const el = c.type === "characterData" ? c.target.parentElement : c.target as Element;
      if (el?.isConnected) own.add(el);
      for (const n of c.addedNodes) if (n.nodeType === 1 && n.isConnected) whole.add(n as Element);
    }
    for (const el of whole) all(el);
    for (const el of own) if (!el.closest(LEAVE)) children(el);
  });
  all(root);
  watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: READ_ALOUD });
  return () => {
    watch.disconnect();
    for (const e of [root, ...root.querySelectorAll("*")]) {
      for (const n of e.childNodes) if (n.nodeType === TEXT && texts.has(n)) { const before = was(n); if (n.nodeValue !== before) n.nodeValue = before; }
      for (const [name, l] of labels.get(e) ?? []) if (e.getAttribute(name) === l.now && l.now !== l.was) e.setAttribute(name, l.was);
    }
    for (const [el, h] of hosts) { el.setAttribute("lang", h.lang); if (h.dir !== null) el.setAttribute("dir", h.dir); }
  };
}
