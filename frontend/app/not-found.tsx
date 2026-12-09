import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';

export default function NotFound() {
  return (
    <section className="bg-surface-muted py-(--spacing-section)">
      <Container narrow className="text-center">
        <p className="text-eyebrow font-semibold text-brand-600 uppercase">Error 404</p>
        <h1 className="mt-4 text-h2">We couldn’t find that page.</h1>
        <p className="mt-5 text-lead text-ink-600">The link may be out of date, or the page may have moved. Try one of these instead.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">Go to the home page</ButtonLink>
          <ButtonLink href="/services/" variant="ghost">
            Our services
          </ButtonLink>
          <ButtonLink href="/contact-us/" variant="ghost">
            Contact us
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
