import {
  Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu,
  Noto_Naskh_Arabic, Noto_Sans_Meetei_Mayek, Noto_Sans_Ol_Chiki, Yatra_One,
} from "next/font/google";

// Every font is built into the app, so visitors never contact Google.
// Only Roman letters load with the page. The rest are the same family in other scripts (or Noto, where Anek has none),
// and a browser only downloads one when its letters are on screen.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-devanagari", preload: false, adjustFontFallback: false });
const bangla = Anek_Bangla({ subsets: ["bengali"], axes: ["wdth"], variable: "--font-bangla", preload: false, adjustFontFallback: false });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], axes: ["wdth"], variable: "--font-gujarati", preload: false, adjustFontFallback: false });
const gurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], axes: ["wdth"], variable: "--font-gurmukhi", preload: false, adjustFontFallback: false });
const kannada = Anek_Kannada({ subsets: ["kannada"], axes: ["wdth"], variable: "--font-kannada", preload: false, adjustFontFallback: false });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], axes: ["wdth"], variable: "--font-malayalam", preload: false, adjustFontFallback: false });
const odia = Anek_Odia({ subsets: ["oriya"], axes: ["wdth"], variable: "--font-odia", preload: false, adjustFontFallback: false });
const tamil = Anek_Tamil({ subsets: ["tamil"], axes: ["wdth"], variable: "--font-tamil", preload: false, adjustFontFallback: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], axes: ["wdth"], variable: "--font-telugu", preload: false, adjustFontFallback: false });
const arabic = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-arabic", preload: false, adjustFontFallback: false });
const meetei = Noto_Sans_Meetei_Mayek({ subsets: ["meetei-mayek"], variable: "--font-meetei", preload: false, adjustFontFallback: false });
const olchiki = Noto_Sans_Ol_Chiki({ subsets: ["ol-chiki"], variable: "--font-olchiki", preload: false, adjustFontFallback: false });

// The big letters, like a painted shop sign. It has Roman and Devanagari; the other scripts use a heavy Anek instead.
const yatra = Yatra_One({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-yatra", adjustFontFallback: false });

export const fonts = [yatra, anek, devanagari, bangla, gujarati, gurmukhi, kannada, malayalam, odia, tamil, telugu, arabic, meetei, olchiki]
  .map((f) => f.variable).join(" ");
