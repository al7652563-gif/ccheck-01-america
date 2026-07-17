import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { InContentMediumRectangleAd, EngagementAd } from "@/components/ads";
import { getQuiz, relatedQuizzes } from "@/lib/quizzes";
import { QuizCard } from "@/components/QuizCard";
import badge from "@/assets/badge.png";

export const Route = createFileRoute("/quiz/$slug")({
  component: QuizPage,
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Nostalgia Quiz` },
      {
        name: "description",
        content: "98% fail this American nostalgia quiz. Can you score perfect?",
      },
    ],
  }),
});

type Phase = "question" | "feedback" | "engagement" | "done";

function QuizPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const quiz = getQuiz(slug);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("question");
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [showedEngagement, setShowedEngagement] = useState(false);
  const adRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "feedback") {
      // Scroll down to the ad so it gets a real viewable impression
      adRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [i, phase]);

  if (!quiz) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl">Quiz not found</h1>
          <Link to="/quizzes" className="retro-btn mt-6 inline-block bg-[var(--color-red)] px-6 py-3 text-[var(--color-cream)]">
            BROWSE QUIZZES
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const total = quiz.questions.length;
  const current = quiz.questions[i];
  const progress = useMemo(() => Math.round(((i + (phase !== "question" ? 1 : 0)) / total) * 100), [i, phase, total]);

  const pickAnswer = (idx: number) => {
    if (phase !== "question") return;
    setPicked(idx);
    if (idx === current.answer) setScore((s) => s + 1);
    setPhase("feedback");
  };

  const goNext = () => {
    const nextIndex = i + 1;
    if (nextIndex >= total) {
      navigate({ to: "/results/$slug", params: { slug }, search: { score, total } as never });
      return;
    }
    // Insert engagement page roughly at midpoint
    if (!showedEngagement && nextIndex >= Math.floor(total / 2)) {
      setShowedEngagement(true);
      setPhase("engagement");
      return;
    }
    setI(nextIndex);
    setPicked(null);
    setPhase("question");
  };

  const continueFromEngagement = () => {
    setI((x) => x + 1);
    setPicked(null);
    setPhase("question");
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 pt-6">
        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm font-semibold text-[var(--color-navy)]">
            <span>
              Question {Math.min(i + 1, total)} / {total}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-cream)]">
            <div
              className="h-full bg-[var(--color-red)] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {phase === "engagement" ? (
          <EngagementCard score={score} answered={i + 1} total={total} onContinue={continueFromEngagement} />
        ) : (
          <article className="paper-card rounded-lg p-5 md:p-8">
            <h1 className="font-serif text-2xl leading-tight text-[var(--color-navy)] md:text-3xl">
              {current.q}
            </h1>
            {current.image && (
              <img
                src={current.image}
                alt=""
                loading="lazy"
                width={1024}
                height={768}
                className="mt-4 h-48 w-full rounded border-2 border-[var(--color-ink)] object-cover md:h-64"
              />
            )}
            <div className="mt-6 grid gap-3">
              {current.options.map((opt, idx) => {
                const correct = idx === current.answer;
                const isPicked = picked === idx;
                const showState = phase === "feedback";
                const base =
                  "retro-btn w-full px-5 py-4 text-left text-lg font-semibold transition-colors";
                const cls = !showState
                  ? "bg-[var(--color-cream)] text-[var(--color-ink)] hover:bg-[var(--color-yellow)]"
                  : correct
                    ? "bg-[oklch(0.78_0.18_140)] text-[var(--color-ink)]"
                    : isPicked
                      ? "bg-[var(--color-red)] text-[var(--color-cream)]"
                      : "bg-[var(--color-cream)] text-[var(--color-ink)] opacity-70";
                return (
                  <button
                    key={opt}
                    onClick={() => pickAnswer(idx)}
                    disabled={showState}
                    className={`${base} ${cls}`}
                  >
                    <span className="mr-2 inline-block w-7 text-center font-display">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                    {showState && correct && <span className="float-right">✓</span>}
                    {showState && isPicked && !correct && <span className="float-right">✗</span>}
                  </button>
                );
              })}
            </div>

            {phase === "feedback" && (
              <div className="mt-6 flex items-center justify-between">
                <span className="font-serif text-lg text-[var(--color-navy)]">
                  {picked === current.answer ? "Nice memory! 🎉" : "Not quite — keep going!"}
                </span>
                <button
                  onClick={goNext}
                  className="retro-btn bg-[var(--color-red)] px-6 py-3 text-[var(--color-cream)]"
                >
                  NEXT QUESTION →
                </button>
              </div>
            )}
          </article>
        )}

        <div ref={adRef} className="my-6">
          <InContentMediumRectangleAd />
        </div>

        <RelatedTease slug={slug} />
      </div>
    </SiteLayout>
  );
}

function EngagementCard({
  score,
  answered,
  total,
  onContinue,
}: {
  score: number;
  answered: number;
  total: number;
  onContinue: () => void;
}) {
  const pct = Math.max(45, Math.round((score / Math.max(answered, 1)) * 100) + 25);
  return (
    <section className="paper-card rounded-lg p-6 text-center md:p-10">
      <img
        src={badge}
        alt=""
        width={160}
        height={160}
        loading="lazy"
        className="mx-auto h-32 w-32 drop-shadow-md"
      />
      <h2 className="mt-4 font-serif text-3xl text-[var(--color-red)] md:text-4xl">
        You're Doing Better Than {pct}% Of Americans!
      </h2>
      <p className="mt-3 text-lg text-[var(--color-ink)]">
        {score} out of {answered} so far — your memory is sharper than most. The next round
        gets juicier. Keep going!
      </p>
      <div className="mt-6 h-4 overflow-hidden rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-cream)]">
        <div
          className="h-full bg-[var(--color-yellow)] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <button
        onClick={onContinue}
        className="retro-btn mt-8 bg-[var(--color-red)] px-8 py-4 text-xl text-[var(--color-cream)]"
      >
        ► CONTINUE QUIZ
      </button>
      <div className="mt-8">
        <EngagementAd />
      </div>
    </section>
  );
}

function RelatedTease({ slug }: { slug: string }) {
  const related = relatedQuizzes(slug, 3);
  return (
    <section className="mt-8">
      <h3 className="font-serif text-2xl text-[var(--color-navy)]">More Nostalgia →</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {related.map((q) => (
          <QuizCard key={q.slug} quiz={q} />
        ))}
      </div>
    </section>
  );
}
