/** Where each step stops, as a part of the scroll. */
export const AT: number[];
export interface Show { go(step: number): void; play(): void; answer(): void; skip(to: Element): void; end(): void }
export function perform(stage: HTMLElement, calm: boolean, tell: { step(i: number): void; playing(on: boolean): void }): Show;
