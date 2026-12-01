"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { formatINR } from "@/lib/money";

type Q = { id: string; q: string; options: { id: string; label: string; hint: string; art: { svg: string; viewBox: string } }[] };
type Result = { engine: string; styles: { style: string; label: string; share: number }[]; picks: { category: string; slug: string; products: { slug: string; name: string; from: number; typeLabel: string; art: { svg: string; viewBox: string } }[] }[] };

export function StyleQuiz({ questions }: { questions: Q[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Result | null>(null);
  const reduce = useReducedMotion();
  const q = questions[step];

  const choose = async (qid: string, oid: string) => {
    const next = { ...answers, [qid]: oid };
    setAnswers(next);
    if (step < questions.length - 1) setStep(step + 1);
    else {
      setStep(questions.length);
      const r = await fetch("/api/style", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: next }) }).catch(() => null);
      if (r?.ok) setRes(await r.json());
    }
  };

  if (step >= questions.length)
    return (
      <div aria-live="polite" data-testid="quiz-result">
        {!res ? (
          <p className="text-graphite-2">Matching your answers to our catalogue…</p>
        ) : (
          <>
            <h2 className="font-display text-3xl font-semibold">Your style: {res.styles[0]?.label}</h2>
            <ul className="mt-4 max-w-md space-y-2">
              {res.styles.map((s) => (
                <li key={s.style} className="grid grid-cols-[10rem_1fr_3rem] items-center gap-3 text-sm">
                  <span>{s.label}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-rule-2">
                    <motion.span className="block h-full bg-indigo" initial={reduce ? false : { width: 0 }} animate={{ width: `${Math.round(s.share * 100)}%` }} transition={{ duration: 0.6 }} />
                  </span>
                  <span className="num text-right text-muted">{Math.round(s.share * 100)}%</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Answered by: {res.engine}</p>
            <div className="mt-10 space-y-10">
              {res.picks.map((g) => (
                <section key={g.slug}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-xl font-semibold">{g.category} for you</h3>
                    <Link href={`/c/${g.slug}`} className="text-sm text-indigo underline">
                      All {g.category.toLowerCase()}
                    </Link>
                  </div>
                  <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {g.products.map((p) => (
                      <li key={p.slug}>
                        <Link href={`/p/${p.slug}`} className="group block">
                          <span className="art drafting block aspect-[4/3] border border-rule-2 p-2">
                            <svg viewBox={p.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: p.art.svg }} />
                          </span>
                          <span className="mt-2 block font-medium group-hover:text-indigo">{p.name}</span>
                          <span className="num text-sm text-muted">from {formatINR(p.from)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <button
              type="button"
              className="mt-10 text-indigo underline"
              onClick={() => {
                setAnswers({});
                setRes(null);
                setStep(0);
              }}
            >
              Take the quiz again
            </button>
          </>
        )}
      </div>
    );

  return (
    <div data-testid="quiz">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="num">
          Question {step + 1} of {questions.length}
        </span>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-rule-2">
          <motion.span className="block h-full bg-indigo" animate={{ width: `${(step / questions.length) * 100}%` }} />
        </span>
        {step > 0 && (
          <button type="button" className="underline" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
      </div>
      <AnimatePresence mode="wait">
        <motion.fieldset key={q.id} initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="mt-6">
          <legend className="font-display text-3xl font-semibold">{q.q}</legend>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {q.options.map((o) => (
              <button key={o.id} type="button" onClick={() => choose(q.id, o.id)} className={`group border bg-sheet p-3 text-left transition-colors hover:border-indigo ${answers[q.id] === o.id ? "border-indigo" : "border-rule"}`} data-testid="quiz-option">
                <span className="art drafting block aspect-[4/3]">
                  <svg viewBox={o.art.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: o.art.svg }} />
                </span>
                <span className="mt-2 block font-medium group-hover:text-indigo">{o.label}</span>
                <span className="block text-sm text-muted">{o.hint}</span>
              </button>
            ))}
          </div>
        </motion.fieldset>
      </AnimatePresence>
    </div>
  );
}
