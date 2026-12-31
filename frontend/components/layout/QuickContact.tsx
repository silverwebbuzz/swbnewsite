import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

const GREETING = 'Hello, I have a question about your services.';
const BUTTON = 'pointer-events-auto grid size-13 place-items-center rounded-full text-white shadow-lift ring-1 ring-white/25 transition-colors';

/**
 * Round contact buttons fixed to the bottom right of every page: WhatsApp and, from tablet size, the
 * call request page (on phones that link is in the menu). The WhatsApp link comes from Settings; empty hides it.
 */
export function QuickContact({ whatsapp }: { whatsapp?: string }) {
  const href = whatsapp && !whatsapp.includes('?') ? `${whatsapp}?text=${encodeURIComponent(GREETING)}` : whatsapp;
  return (
    <aside aria-label="Quick contact" className="pointer-events-none fixed right-4 bottom-4 z-30 flex flex-col gap-3 md:right-5 md:bottom-5 print:hidden">
      <Link href="/uae/request-a-call/#contact" title="Request a call" className={`${BUTTON} bg-ink-950 hover:bg-ink-850 max-md:hidden`}>
        <Icon name="phone" className="size-5" />
        <span className="sr-only">Request a call</span>
      </Link>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" title="WhatsApp us" className={`${BUTTON} bg-[#0f7a5f] hover:bg-[#0c634d]`}>
          <Icon name="whatsapp" className="size-6" />
          <span className="sr-only">WhatsApp us (opens in a new tab)</span>
        </a>
      ) : null}
    </aside>
  );
}
