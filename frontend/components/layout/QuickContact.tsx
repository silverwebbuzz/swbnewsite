import { Icon } from '@/components/ui/Icon';

/** Round email button fixed to the bottom right of every page. The address comes from Settings. */
export function QuickContact({ email }: { email: string }) {
  return (
    <aside aria-label="Quick contact" className="fixed right-4 bottom-4 z-30 md:right-5 md:bottom-5 print:hidden">
      <a
        href={`mailto:${email}`}
        title={`Email ${email}`}
        className="grid size-13 place-items-center rounded-full bg-brand-600 text-white shadow-lift ring-1 ring-white/25 transition-colors hover:bg-brand-700"
      >
        <Icon name="mail" className="size-6" />
        <span className="sr-only">Email us at {email}</span>
      </a>
    </aside>
  );
}
