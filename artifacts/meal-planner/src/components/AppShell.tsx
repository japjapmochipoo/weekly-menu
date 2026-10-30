import { Link, useLocation } from 'wouter';
import { BookOpen, ClipboardList, CookingPot, Leaf } from 'lucide-react';
import type { ReactNode } from 'react';

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const nav = [
    { href: '/', label: 'This week', icon: CookingPot },
    { href: '/recipes', label: 'Recipe book', icon: BookOpen },
    { href: '/shopping-list', label: 'Shopping list', icon: ClipboardList },
  ];

  return (
    <div className="min-h-[100dvh] text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          <Link href="/" className="flex items-center gap-3 rounded-xl" data-testid="link-brand">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
              <Leaf size={21} strokeWidth={1.7} />
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-lg font-semibold tracking-tight">Sunday Table</span>
              <span className="hidden text-[10px] font-semibold uppercase tracking-[.2em] text-muted-foreground sm:block">A weekly kitchen ritual</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            {nav.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? location === '/' : location.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  data-testid={`link-nav-${href === '/' ? 'week' : href.slice(1)}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-primary/5 hover:text-foreground'}`}
                >
                  <Icon size={16} />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
        {children}
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs tracking-wide text-muted-foreground md:px-8">
        Made for the meals that bring everyone back to the table.
      </footer>
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, action }: {
  eyebrow: string; title: string; description?: string; action?: ReactNode;
}) {
  return (
    <div className="mb-9 flex flex-col justify-between gap-5 border-b border-border/70 pb-7 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-primary">{eyebrow}</p>
        <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ButtonLink({ href, children, testId, subtle = false }: {
  href: string; children: ReactNode; testId: string; subtle?: boolean;
}) {
  return <Link href={href} data-testid={testId} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 ${subtle ? 'border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary' : 'bg-primary text-primary-foreground shadow-sm hover:shadow-md'}`}>{children}</Link>;
}

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' | 'info' }) {
  const tones = {
    error: 'border-destructive/25 bg-destructive/5 text-destructive',
    success: 'border-primary/25 bg-primary/5 text-primary',
    info: 'border-accent/25 bg-accent/5 text-foreground',
  };
  return <div role="status" data-testid={`status-${tone}`} className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
