import { describe, expect, it } from "vitest";
import { withoutHidden } from "./upload";

const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
const part = (kind: number, body: number[]) => [0xff, kind, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
/** What a phone writes: "this way up", little end first, then a place. */
const exif = (turn: number) => part(0xe1, [...text("Exif"), 0, 0, 0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, turn, 0, 0, 0, 0, 0, 0, 0, ...text("GPS 12.97")]);
const TABLE = part(0xdb, [1, 2, 3]);
const PICTURE = [...part(0xda, [1]), 7, 0xff, 0, 8, 0xff, 0xd0, 9]; // a stuffed FF and a restart are part of the picture
const jpeg = (...parts: number[][]) => new Uint8Array([0xff, 0xd8, ...parts.flat()]);
const END = [0xff, 0xd9];
const clean = (b: Uint8Array<ArrayBuffer>) => withoutHidden(b, "image/jpeg");

describe("hidden details in a photo", () => {
  it("takes out the place, comments and anything after the end, and keeps the picture", () => {
    const photo = jpeg(exif(1), part(0xfe, text("Riya's phone")), TABLE, PICTURE, END, text("a second picture"));
    expect(clean(photo)).toEqual(jpeg(TABLE, PICTURE, END));
  });
  it("keeps which way up it is", () => {
    const got = clean(jpeg(exif(6), TABLE, PICTURE, END))!;
    expect(String.fromCharCode(...got)).not.toContain("GPS");
    expect(clean(got)).toEqual(got); // cleaning it again reads the same turn
    expect(got.length).toBe(jpeg(TABLE, PICTURE, END).length + 36);
  });
  it("keeps every scan of a progressive photo", () => {
    const photo = jpeg(PICTURE, TABLE, PICTURE, END);
    expect(clean(photo)).toEqual(photo);
  });
  it("refuses a broken one", () => expect(clean(new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0]))).toBeNull());
  it("leaves other files alone", () => { const pdf = new Uint8Array([1, 2]); expect(withoutHidden(pdf, "application/pdf")).toBe(pdf); });
});
