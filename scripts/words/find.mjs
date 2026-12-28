// Finds every sentence the app can show, by reading the code. A changing part becomes {0}, {1}…
// "We called {0} times" is one entry, however many pieces React draws it in.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { COPY } from "../../src/components/copy.ts";
import { LANGUAGES } from "../../src/core/languages.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const K = ts.SyntaxKind;
const SKIP = /\.test\.tsx?$|\.d\.ts$|\/(bot|screens|voice-test|ScreensGallery|core\/search|db\/(accounts|supabase|client|store|sessions?)\.ts|voice\/(sarvam|text-agent)\.ts|fonts\.ts|ui-words|messages|review|recorded|shaders|scene|look|use-look|icons|translations|words-of|Speak\.tsx)/;
// Attributes nobody reads or hears.
const QUIET = /^(className|class|href|src|id|key|type|role|name|lang|dir|k|d|style|rel|target|method|kind|poster|srcLang|preload|autoComplete|inputMode|enterKeyHint|accept|viewBox|fill|stroke.*|transform|preserveAspectRatio|icon|tone|look|size|value|htmlFor|aria-(labelledby|describedby|live|current|controls|haspopup|hidden|expanded|pressed|checked|atomic|busy)|data-.*|act|mood|strip|paper|wear|rows|step|event)$/;

const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : []; });

/** Everything an expression can turn into, with \0 for the parts only known while the app runs. */
function shapes(e) {
  if (!e) return ["\0"];
  if (ts.isStringLiteralLike(e)) return [e.text];
  if (ts.isNumericLiteral(e)) return [e.text];
  if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isNonNullExpression(e) || ts.isSatisfiesExpression(e)) return shapes(e.expression);
  if (ts.isTemplateExpression(e)) return e.templateSpans.reduce((all, s) => all.flatMap((a) => shapes(s.expression).map((x) => a + x + s.literal.text)), [e.head.text]).slice(0, 12);
  if (ts.isConditionalExpression(e)) return [...new Set([...shapes(e.whenTrue), ...shapes(e.whenFalse)])];
  if (ts.isBinaryExpression(e)) {
    const op = e.operatorToken.kind;
    if (op === K.PlusToken) return shapes(e.left).flatMap((a) => shapes(e.right).map((b) => a + b));
    if (op === K.AmpersandAmpersandToken) return [...new Set(["", ...shapes(e.right)])];
    if (op === K.BarBarToken || op === K.QuestionQuestionToken) return [...new Set([...shapes(e.left), ...shapes(e.right)])];
  }
  return ["\0"];
}
const drawsElements = (n) => { let yes = false; const walk = (x) => { if (ts.isJsxElement(x) || ts.isJsxSelfClosingElement(x) || ts.isJsxFragment(x)) yes = true; else if (!yes) ts.forEachChild(x, walk); }; walk(n); return yes; };
/** JSX drops line breaks and the spaces around them. */
const tidy = (t) => { const l = t.split(/\r?\n/); return l.map((s, i) => { let x = s.replace(/\t/g, " "); if (i) x = x.trimStart(); if (i < l.length - 1) x = x.trimEnd(); return x; }).filter((s) => s).join(" "); };
const ENTITY = { "&nbsp;": "\u00a0", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”", "&middot;": "·", "&hellip;": "…", "&ndash;": "–", "&times;": "×", "&rarr;": "→" };

const clean = (s) => { let i = 0; return s.replace(/\0(\s*\0)*|\{[a-z]+\}/g, () => `{${i++}}`).replace(/\s+/g, " ").trim(); };
/** Names stay as they are, and these are code that looks like words. */
const JUNK = /^(?!today$|kal$|kab\?$|or$)[\p{Ll}]+$|^[a-z]+([A-Z][a-z]+|\d)+t?$|\dpx|^\{0\}px|^M\{0\}|\/api\/|git clone|^(Kal Pakka|KAL PAKKA|Sarvam|Prism|Saaras|Bulbul|Dictate|Esc|Ctrl K|English|Arrow)$|Control\+K|\.env|^\.theatre|s linear$|^Sarvam Translate$|vercel\.app|^\{0\} \| Kal|^[\p{P}\s]*$/u;
const wordy = (s) => /\p{L}{2,}/u.test(s.replace(/\{\d\}/g, "")) && !/[\u0900-\u1cff\u0600-\u06ff\uabc0-\uabff]/.test(s);
/** A lone string in the code, away from any markup: is it for people? */
const prose = (s) => wordy(s) && !/^(https?:|\/|\.|#|@|--|var\(|data:|use |[a-z]+[-_:/.][a-z])/.test(s) && !/[{}<>]=|=>|;\s*$|\$\{|\\/.test(s.replace(/\{\d\}/g, "")) &&
  (/^["“‘(]?[A-Z][^_]*$/.test(s) && !/^[A-Z][a-z]+[A-Z]|^[A-Z_\d]+$|^[A-Z][a-z]+\/[A-Z]/.test(s) || /^\{0\}.* \p{L}+.*[.?!,:]?$/u.test(s) || /^[a-z’'“”, {}\d]+ [a-z’'“”., {}\d]+$/.test(s) && /\s/.test(s) && !/(flex|grid|px-|rounded|sr-only)/.test(s));

/** Words that reach the screen from a date, a job or the sample story, and not from a sentence in the code. */
const ALSO = ("Monday Tuesday Wednesday Thursday Friday Saturday Sunday Mon Tue Wed Thu Fri Sat Sun January February March April May June July August September October November December " +
  "Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec Carpenter Electrician Tailor Plumber Painter Mechanic Mason Welder Cook Driver Cleaner Contractor Designer Shopkeeper Technician Supplier Vendor Printer Photographer Decorator Caterer Host Worker").split(" ").concat(Object.values(LANGUAGES).map((l) => l.name).filter((n) => n !== "English"),
  "blocked", "firm", "vague", "done", "refused", "opt out", "Promises marked kept", "Marked missed", "Not yet verified", "Tasks promised multiple dates", "Tasks waiting on other work", "Decisions waiting for you");

export function find() {
  const out = new Map(ALSO.map((w) => [w, new Set(["dates and jobs"])]));
  const add = (s, file, test = wordy) => { const c = clean(s); if (c && test(c) && !JUNK.test(c) && c.length < 700) (out.get(c) ?? out.set(c, new Set()).get(c)).add(file); };
  for (const [en] of Object.values(COPY)) add(en, "src/components/copy.ts");
  for (const path of files(join(ROOT, "src")).filter((p) => !SKIP.test(p))) {
    const file = relative(ROOT, path), screens = /^src\/(components|app\/(?!api))/.test(file);
    const src = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const seen = new Set();
    const children = (kids) => {
      let runs = [""];
      const flush = () => { for (const r of runs) add(r, file); runs = [""]; };
      for (const c of kids) {
        if (ts.isJsxText(c)) { const t = tidy(c.text).replace(/&\w+;/g, (x) => ENTITY[x] ?? x); runs = runs.map((r) => r + t); }
        else if (ts.isJsxExpression(c)) {
          if (!c.expression) continue;
          if (drawsElements(c.expression)) flush();
          else { seen.add(c.expression); const s = shapes(c.expression); runs = runs.flatMap((r) => s.map((x) => r + x)).slice(0, 24); }
        } else flush();
      }
      flush();
    };
    const visit = (n, quiet) => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) children(n.children);
      if (ts.isJsxAttribute(n)) {
        const name = n.name.getText();
        if (name === "name" && n.initializer && ts.isStringLiteral(n.initializer) && /^[A-Z]/.test(n.initializer.text)) add(n.initializer.text, file); // a heading, not a form field
        if (QUIET.test(name)) return n.initializer && ts.isJsxExpression(n.initializer) && drawsElements(n.initializer) ? ts.forEachChild(n, (c) => visit(c, true)) : undefined;
        if (n.initializer && ts.isStringLiteral(n.initializer)) add(n.initializer.text, file);
        else if (n.initializer?.expression && !drawsElements(n.initializer) && !ts.isArrowFunction(n.initializer.expression)) for (const s of shapes(n.initializer.expression)) add(s, file, /label|title|placeholder|alt/i.test(name) ? wordy : prose);
      }
      if (!quiet && (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n))) {
        const p = n.parent;
        const code = ts.isPropertyAssignment(p) && (p.name === n || /^(className|href|src|id|type|lang|model|path|url|viewTransitionName|file|icon|column|table)$/.test(p.name.getText())) || ts.isCaseClause(p) || ts.isElementAccessExpression(p) || ts.isLiteralTypeNode(p) || ts.isExternalModuleReference(p) ||
          ts.isBinaryExpression(p) && [K.EqualsEqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.InKeyword].includes(p.operatorToken.kind) || ts.isJsxAttribute(p) || ts.isTaggedTemplateExpression(p);
        // Outside the screens, only what is sent back as an error or a message can reach anyone.
        const told = screens || /^src\/(db\/(apply|sample|seed)|core\/)/.test(file) || (() => { for (let x = p, i = 0; x && i < 5; x = x.parent, i++) if (ts.isPropertyAssignment(x) && /^(error|message|said|text|line|label|reason|note|title|summary)$/.test(x.name.getText()) || ts.isCallExpression(x) && /problem|fail|refuse|sorry|json|HttpError|Refused|bad|say/i.test(x.expression.getText()) || ts.isNewExpression(x) && /Error|Refus|Problem/.test(x.expression.getText())) return true; return false; })();
        if (!code && told) for (const s of shapes(n)) add(s, file, prose);
      }
      ts.forEachChild(n, (c) => visit(c, quiet));
    };
    visit(src, false);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = [...find()].sort(([, a], [, b]) => ([...a][0] < [...b][0] ? -1 : 1));
  for (const [s, f] of all) console.log(`${[...f].map((x) => x.replace(/^src\/(components\/)?/, "")).slice(0, 2).join(",")}\t${s}`);
  console.error(all.length, "sentences,", all.reduce((n, [s]) => n + s.length, 0), "letters");
}
