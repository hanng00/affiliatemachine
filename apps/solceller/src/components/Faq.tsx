interface FaqProps {
  title: string;
  questions: { question: string; answer: string }[];
}

export function Faq({ title, questions }: FaqProps) {
  return (
    <section id="faq" className="wrap section grid gap-x-20 gap-y-7 lg:grid-cols-[2fr_3fr]">
      <h2 className="heading-2">{title}</h2>
      <div className="border-t border-border">
        {questions.map((f) => (
          <details key={f.question} className="group border-b border-border">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold leading-snug [&::-webkit-details-marker]:hidden">
              {f.question}
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="shrink-0 group-open:rotate-180"
              >
                <path d="M2 5 L8 11 L14 5" />
              </svg>
            </summary>
            <p className="max-w-[65ch] pb-6 text-muted-foreground">{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
