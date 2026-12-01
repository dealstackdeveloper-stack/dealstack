import Link from "next/link";

type InfoPageProps = {
  title: string;
  intro: string;
  sections?: { heading: string; body: string }[];
};

export default function InfoPage({ title, intro, sections = [] }: InfoPageProps) {
  return (
    <main className="min-h-[60vh] bg-[#080b12] px-4 py-12 text-white sm:px-8 sm:py-16">
      <article className="mx-auto max-w-4xl">
        <p className="mb-3 text-sm font-bold uppercase tracking-widest text-yellow-400">Dealstack</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-gray-300">{intro}</p>
        <div className="mt-10 space-y-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-bold text-yellow-400">{section.heading}</h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-300">{section.body}</p>
            </section>
          ))}
        </div>
        <p className="mt-12 border-t border-white/15 pt-6 text-gray-400">
          Need help? <Link href="/contact" className="text-yellow-400 underline underline-offset-4 hover:text-yellow-300">Contact Dealstack</Link>.
        </p>
      </article>
    </main>
  );
}
