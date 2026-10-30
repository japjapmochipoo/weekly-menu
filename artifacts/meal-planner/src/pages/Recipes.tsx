import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { getListRecipesQueryKey, useDeleteRecipe, useListRecipes } from '@workspace/api-client-react';
import type { RecipeCategory } from '@workspace/api-client-react';
import { ArrowRight, BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { ButtonLink, Notice, PageHeading } from '@/components/AppShell';

const categoryOptions: (RecipeCategory | 'All')[] = ['All', 'Chicken', 'Meat', 'Seafood'];

export default function RecipeLibrary() {
  const client = useQueryClient();
  const { data: recipes, isLoading, isError, refetch } = useListRecipes({ query: { queryKey: getListRecipesQueryKey() } });
  const deleteRecipe = useDeleteRecipe();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<RecipeCategory | 'All'>('All');
  const [message, setMessage] = useState('');
  const filtered = useMemo(() => (recipes ?? []).filter((recipe) =>
    (category === 'All' || recipe.category === category) && recipe.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())
  ), [recipes, search, category]);

  const removeRecipe = (id: number, name: string) => {
    if (!window.confirm(`Delete “${name}” from your recipe book?`)) return;
    deleteRecipe.mutate({ id }, {
      onSuccess: () => {
        setMessage(`${name} was removed.`);
        client.invalidateQueries({ queryKey: getListRecipesQueryKey() });
      },
    });
  };

  return (
    <div className="page-enter">
      <PageHeading eyebrow="Collected & kept" title="Recipe book" description="A home for the dishes you return to. Search, sort by category, and open any recipe to cook or edit it." action={<ButtonLink href="/add-recipe" testId="link-add-recipe"><Plus size={17} />Add recipe</ButtonLink>} />
      <div className="mb-7 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input className="field pl-11" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a recipe…" data-testid="input-recipe-search" aria-label="Search recipes" />
        </label>
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border/70 bg-card p-1">
          {categoryOptions.map((option) => <button key={option} type="button" onClick={() => setCategory(option)} data-testid={`button-filter-${option.toLowerCase()}`} aria-pressed={category === option} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${category === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-primary/5 hover:text-foreground'}`}>{option}</button>)}
        </div>
      </div>
      {message && <div className="mb-5"><Notice tone="success">{message}</Notice></div>}
      {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((item) => <div key={item} className="h-56 animate-pulse rounded-3xl bg-primary/10" />)}</div>
        : isError ? <div><Notice>We couldn’t load your recipes just now.</Notice><button data-testid="button-retry-library" onClick={() => refetch()} className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Try again</button></div>
        : filtered.length === 0 ? <div className="paper-panel rounded-3xl border border-border/70 px-6 py-14 text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><BookOpen size={22} /></span>
          <h2 className="font-serif text-2xl">{recipes?.length ? 'No recipes match that search.' : 'Your recipe book is still open.'}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{recipes?.length ? 'Try a different name or category.' : 'Save a recipe from a link or bring in screenshots of a favorite.'}</p>
          {!recipes?.length && <div className="mt-5"><ButtonLink href="/add-recipe" testId="link-add-empty-recipe">Add your first recipe <ArrowRight size={15} /></ButtonLink></div>}
        </div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((recipe, index) => <article key={recipe.id} data-testid={`card-recipe-${recipe.id}`} className="paper-panel group overflow-hidden rounded-3xl border border-border/70 transition-transform hover:-translate-y-1">
            <Link href={`/recipes/${recipe.id}`} data-testid={`link-recipe-${recipe.id}`} className="block">
              <div className="relative h-44 overflow-hidden bg-primary/10">
                {recipe.image ? <img data-testid={`img-recipe-${recipe.id}`} src={recipe.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <div className="flex h-full items-end bg-[radial-gradient(ellipse_at_70%_10%,hsl(var(--accent)/.2),transparent_55%),linear-gradient(145deg,hsl(var(--primary)/.12),hsl(var(--background)))] p-5"><span className="font-serif text-4xl italic text-primary/35">{String(index + 1).padStart(2, '0')}</span></div>}
                <span className="absolute left-4 top-4 rounded-full border border-background/80 bg-background/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-primary">{recipe.category}</span>
              </div>
              <div className="p-5">
                <h2 data-testid={`text-recipe-name-${recipe.id}`} className="font-serif text-xl leading-snug">{recipe.name}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{recipe.ingredients.length ? `${recipe.ingredients.length} ingredients` : 'Recipe details ready to fill in'}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Open recipe <ArrowRight size={15} /></span>
              </div>
            </Link>
            <div className="flex justify-end border-t border-border/60 px-4 py-2">
              <Link href={`/recipes/${recipe.id}/edit`} data-testid={`link-edit-recipe-${recipe.id}`} className="rounded-lg px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-primary/5 hover:text-primary">Edit</Link>
              <button type="button" disabled={deleteRecipe.isPending} onClick={() => removeRecipe(recipe.id, recipe.name)} data-testid={`button-delete-recipe-${recipe.id}`} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-destructive/5 hover:text-destructive disabled:opacity-50"><Trash2 size={14} />Delete</button>
            </div>
          </article>)}
        </div>}
    </div>
  );
}
