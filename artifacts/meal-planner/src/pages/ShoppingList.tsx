import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { getListRecipesQueryKey, useListRecipes } from '@workspace/api-client-react';
import type { Recipe, RecipeCategory } from '@workspace/api-client-react';
import { Check, Clipboard, ExternalLink, ShoppingBasket } from 'lucide-react';
import { ButtonLink, Notice, PageHeading } from '@/components/AppShell';

const categories: RecipeCategory[] = ['Chicken', 'Meat', 'Seafood'];
type SelectedPlan = Record<RecipeCategory, number[]>;
type ListItem = { key: string; name: string; quantities: string[]; recipeNames: string[] };

function readPlan(): SelectedPlan | null {
  try {
    const value = localStorage.getItem('sunday-table-plan');
    return value ? JSON.parse(value) as SelectedPlan : null;
  } catch { return null; }
}

export default function ShoppingList() {
  const { data: recipes, isLoading, isError, refetch } = useListRecipes({ query: { queryKey: getListRecipesQueryKey() } });
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('sunday-table-checked') ?? '{}') as Record<string, boolean>; } catch { return {}; }
  });
  const [copied, setCopied] = useState(false);
  const plan = readPlan();
  const selectedRecipes = useMemo(() => {
    const ids = categories.flatMap((category) => plan?.[category] ?? []);
    return ids.map((id) => (recipes ?? []).find((recipe) => recipe.id === id)).filter((recipe): recipe is Recipe => Boolean(recipe));
  }, [recipes, plan]);
  const items = useMemo(() => {
    const merged = new Map<string, ListItem>();
    selectedRecipes.forEach((recipe) => recipe.ingredients.forEach((ingredient) => {
      const normalized = ingredient.name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
      if (!normalized) return;
      const item = merged.get(normalized) ?? { key: normalized, name: ingredient.name.trim(), quantities: [], recipeNames: [] };
      if (ingredient.quantity.trim() && !item.quantities.includes(ingredient.quantity.trim())) item.quantities.push(ingredient.quantity.trim());
      if (!item.recipeNames.includes(recipe.name)) item.recipeNames.push(recipe.name);
      merged.set(normalized, item);
    }));
    return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedRecipes]);

  const toggle = (key: string) => {
    setChecked((current) => {
      const next = { ...current, [key]: !current[key] };
      localStorage.setItem('sunday-table-checked', JSON.stringify(next));
      return next;
    });
  };
  const copyList = async () => {
    const content = items.map((item) => `${checked[item.key] ? '[x]' : '[ ]'} ${item.name}${item.quantities.length ? ` — ${item.quantities.join(' + ')}` : ''}`).join('\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (isLoading) return <div aria-label="Loading shopping list" className="space-y-4">{[1, 2, 3, 4, 5].map((item) => <div key={item} className="h-16 animate-pulse rounded-2xl bg-primary/10" />)}</div>;
  if (isError) return <div><Notice>We couldn’t assemble the shopping list.</Notice><button type="button" onClick={() => refetch()} data-testid="button-retry-shopping-list" className="mt-4 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Try again</button></div>;

  return <div className="page-enter">
    <PageHeading eyebrow="From your six picks" title="Shopping list" description="Ingredients from this week’s plan, merged where names match and ready to take to the shop." action={<button type="button" onClick={copyList} disabled={items.length === 0} data-testid="button-copy-shopping-list" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/25 bg-card px-5 py-3 text-sm font-semibold text-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">{copied ? <Check size={16} /> : <Clipboard size={16} />}{copied ? 'Copied' : 'Copy list'}</button>} />
    {selectedRecipes.length === 0 ? <div className="paper-panel rounded-3xl border border-border/70 px-6 py-14 text-center">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ShoppingBasket size={22} /></span>
      <h2 className="font-serif text-2xl">Choose this week’s meals first.</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Your shopping list follows the six recipes currently selected in the weekly planner.</p>
      <div className="mt-5"><ButtonLink href="/" testId="link-shopping-list-to-planner">Go to the weekly menu</ButtonLink></div>
    </div> : <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <section className="paper-panel overflow-hidden rounded-3xl border border-border/70">
        <div className="flex items-center justify-between border-b border-border/70 bg-primary/5 px-5 py-4 md:px-7">
          <div><h2 className="font-serif text-xl">What to pick up</h2><p className="mt-1 text-xs text-muted-foreground">{items.length} ingredients · {selectedRecipes.length} planned recipes</p></div>
          <span className="font-mono text-xs text-primary">{items.filter((item) => checked[item.key]).length}/{items.length}</span>
        </div>
        {items.length === 0 ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">These recipes don’t have ingredients yet.</p> : <ul className="divide-y divide-border/60">
          {items.map((item) => <li key={item.key} data-testid={`row-shopping-item-${item.key.replace(/[^a-z0-9]+/g, '-')}`} className="flex items-start gap-3 px-5 py-4 md:px-7">
            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
              <input type="checkbox" checked={Boolean(checked[item.key])} onChange={() => toggle(item.key)} data-testid={`checkbox-shopping-item-${item.key.replace(/[^a-z0-9]+/g, '-')}`} className="mt-1 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]" />
              <span className={`min-w-0 flex-1 ${checked[item.key] ? 'text-muted-foreground line-through' : ''}`}>
                <span className="block font-medium" data-testid={`text-shopping-item-${item.key.replace(/[^a-z0-9]+/g, '-')}`}>{item.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{item.quantities.length ? item.quantities.join(' + ') : 'Quantity not specified'}</span>
              </span>
            </label>
            <a href={`https://www.sainsburys.co.uk/gol-ui/SearchResults/${encodeURIComponent(item.name)}`} target="_blank" rel="noreferrer" data-testid={`link-sainsburys-${item.key.replace(/[^a-z0-9]+/g, '-')}`} aria-label={`Search Sainsbury's for ${item.name}`} className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-primary/5 hover:text-primary"><ExternalLink size={16} /></a>
          </li>)}
        </ul>}
      </section>
      <aside className="space-y-4">
        <section className="rounded-3xl border border-border/70 bg-card p-5">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-primary">Cooking this week</p>
          <ul className="space-y-3">{selectedRecipes.map((recipe) => <li key={recipe.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0"><Link href={`/recipes/${recipe.id}`} data-testid={`link-shopping-recipe-${recipe.id}`} className="text-sm font-medium leading-snug hover:text-primary hover:underline">{recipe.name}</Link><p className="mt-1 text-xs text-muted-foreground">{recipe.category}</p></li>)}</ul>
        </section>
        <Notice tone="info">Ingredients with the same name are combined. Quantities stay visible as written in each recipe.</Notice>
      </aside>
    </div>}
  </div>;
}
