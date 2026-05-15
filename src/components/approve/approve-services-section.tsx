import { FIRM_SERVICES } from "@/data/firm-services";
import { cn } from "@/lib/utils";

export function ApproveServicesSection() {
  return (
    <section className="border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/40 px-6 py-14 sm:px-8 sm:py-16" aria-labelledby="approve-services-heading">
      <div className="mx-auto max-w-5xl">
        <h2
          id="approve-services-heading"
          className="mx-auto max-w-2xl text-center font-serif text-2xl font-medium leading-snug tracking-tight text-[var(--text-charcoal)] sm:text-[1.75rem] md:text-3xl"
        >
          Want Better Control Over Your Money?
        </h2>
        <ul className="mt-10 grid list-none gap-4 sm:grid-cols-2 sm:gap-5">
          {FIRM_SERVICES.map(({ Icon, title, description }) => (
            <li key={title}>
              <article
                className={cn(
                  "group flex h-full flex-col rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-6 shadow-[0_1px_3px_rgba(30,30,30,0.04)] transition-[box-shadow,transform,border-color] duration-200",
                  "hover:border-[#dcd8cf] hover:shadow-[0_4px_20px_rgba(30,30,30,0.06)] motion-safe:hover:-translate-y-px"
                )}
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--surface-ivory)] text-[var(--accent-forest)] transition-colors group-hover:border-[#dcd8cf]">
                  <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden />
                </div>
                <h3 className="font-serif text-base font-medium leading-snug text-[var(--text-charcoal)]">{title}</h3>
                <p className="mt-2 flex-1 text-[0.8125rem] leading-[1.65] text-[var(--text-slate)]">{description}</p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
