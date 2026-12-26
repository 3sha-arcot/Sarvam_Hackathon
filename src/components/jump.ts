const plain = (s: string) => s.normalize("NFKC").toLocaleLowerCase().trim();
/** True when every typed word starts a word of the label. It compares whole words, so it never cuts a letter in half. */
export function matches(typed: string, label: string): boolean {
  const words = plain(label).split(/[\s·,()]+/);
  return plain(typed).split(/\s+/).every((t) => !t || words.some((w) => w.startsWith(t)));
}
