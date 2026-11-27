export default function PageIntro({ title, description }: { title: string; description: string }) {
    return (
        <section className="border-b border-slate-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">{title}</h1>
                <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{description}</p>
            </div>
        </section>
    );
}
