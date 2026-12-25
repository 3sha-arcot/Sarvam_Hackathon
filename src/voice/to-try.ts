/** The agent's first question is whether they can talk, so this always comes first. */
const YES = "Haan, boliye.";

/**
 * What to offer next in a typed call. Each script is one way the call can go, line by line.
 * Once they pick one, only its next line is offered, so the answers never contradict each other.
 */
export function toTry(scripts: string[][], said: string[]): string[] {
  if (scripts.length === 0) return [];
  if (said.length === 0) return [YES];
  const chosen = scripts.find(([first]) => said.includes(first));
  return chosen ? chosen.filter((line) => !said.includes(line)).slice(0, 1) : scripts.map(([first]) => first);
}
