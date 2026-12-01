import type { Metadata } from "next";
import { QUIZ, STYLE_ENGINE } from "@/ai/style";
import { renderArt } from "@/art/render";
import { paletteFor } from "@/art/palette";
import { StyleQuiz } from "@/components/StyleQuiz";

export const metadata: Metadata = {
  title: "Style quiz: find your furniture style",
  description: "Six quick questions about homes you love. We match your answers to sofas, beds, wardrobes and dining sets that suit your style.",
  alternates: { canonical: "/style-quiz" },
};

const SIZE: Record<string, [number, number, number]> = {
  "carved-bed": [66, 84, 42],
  "platform-bed": [66, 84, 42],
  "upholstered-bed": [66, 84, 42],
  "cane-chair": [28, 30, 32],
  loveseat: [56, 34, 33],
  "wardrobe-2": [36, 22, 84],
  chesterfield: [84, 36, 30],
  "l-sofa": [96, 66, 33],
  "wooden-sofa": [80, 32, 34],
  recliner: [36, 38, 40],
  cushions: [26, 6, 16],
  "sofa-3": [78, 34, 33],
  almirah: [48, 22, 78],
  "sliding-wardrobe": [72, 24, 84],
  bookshelf: [30, 12, 60],
  "dining-6": [84, 36, 30],
  "chair-mesh": [26, 26, 46],
};

export default function StyleQuizPage() {
  const questions = QUIZ.map((q) => ({
    id: q.id,
    q: q.q,
    options: q.options.map((o) => {
      const [w, d, h] = SIZE[o.art.type] ?? [36, 18, 30];
      const a = renderArt({ type: o.art.type, w, d, h, pal: paletteFor(o.art.options, o.art.options.colour ?? ""), seed: o.id.length * 31 }, { aspect: 4 / 3 });
      return { id: o.id, label: o.label, hint: o.hint, art: { svg: a.svg, viewBox: a.viewBox } };
    }),
  }));
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 pb-10 md:px-6">
      <h1 className="font-display text-[2.4rem] leading-none font-bold sm:text-5xl" style={{ fontStretch: "80%" }}>
        Find your style
      </h1>
      <p className="mt-3 max-w-[60ch] text-graphite-2">Pick what you like best, six times. There are no wrong answers.</p>
      <p className="mt-1 text-xs text-muted">How it works: {STYLE_ENGINE}.</p>
      <div className="mt-8">
        <StyleQuiz questions={questions} />
      </div>
    </div>
  );
}
