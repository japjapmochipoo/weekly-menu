import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'wouter';
import { getGetRecipeQueryKey, getListRecipesQueryKey, useBackfillRecipe, useDeleteRecipe, useGetRecipe } from '@workspace/api-client-react';
import { ArrowLeft, ArrowUpRight, BookOpen, LoaderCircle, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { ButtonLink, Notice } from '@/components/AppShell';

export default function RecipeDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const client = useQueryClient();
  const [, setLocation] = useLocation();
  const { data: recipe, isLoading, isError, refetch } = useGetRecipe(id, { query: { enabled: Number.isFinite(id) && id > 0, queryKey: getGetRecipeQueryKey(id) } });
  const backfill = useBackfillRecipe();
  const deleteRecipe = useDeleteRecipe();
  const needsBackfill = Boolean(recipe?.sourceUrl && (!recipe.ingredients.length || !recipe.method.trim()));

  const handleBackfill = () => {
    backfill.mutate({ id }, {
      onSuccess: (updated) => {
        client.setQueryData(getGetRecipeQueryKey(id), updated);
        client.invalidateQueries({ queryKey: getListRecipesQueryKey() });
      },
    });
  };
  const handleDelete = () => {
    if (!recipe || !window.confirm(`Delete “${recipe.name}” from your recipe book?`)) return;
    deleteRecipe.mutate({ id }, {
      onSuccess: () => {
        client.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        client.removeQueries({ queryKey: getGetRecipeQueryKey(id) });
        setLocation('/recipes');
      },
    });
  };

  if (isLoading) return <div className="space-y-6" aria-label="Loading recipe"><div className="h-64 animate-pulse rounded-3xl bg-primary/10" /><div className="h-16 animate-pulse rounded-2xl bg-primary/10" /><div className="h-48 animate-pulse rounded-3xl bg-primary/10" /></div>;
  if (isError || !recipe) return <div className="mx-auto max-w-xl py-12"><Notice>We couldn’t open this recipe. It may have moved or been removed.</Notice><button type="button" onClick={() => refetch()} data-testid="button-retry-recipe-detail" className="mt-4 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Try again</button></div>;

  return <article className="page-enter">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <ButtonLink href="/recipes" testId="link-back-to-library" subtle><ArrowLeft size={15} />Recipe book</ButtonLink>
      <div className="flex flex-wrap gap-2">
        <Link href={`/recipes/${id}/edit`} data-testid="link-edit-recipe-detail" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/40 hover:text-primary"><Pencil size={15} />Edit</Link>
        <button type="button" onClick={handleDelete} disabled={deleteRecipe.isPending} data-testid="button-delete-recipe-detail" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-destructive/20 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"><Trash2 size={15} />Delete</button>
      </div>
    </div>
    {backfill.isError && <div className="mb-5"><Notice>We couldn’t fill in this recipe from its source link. You can still edit it by hand.</Notice></div>}
    {backfill.isSuccess && <div className="mb-5"><Notice tone="success">Recipe details were filled in from the source.</Notice></div>}
    {deleteRecipe.isError && <div className="mb-5"><Notice>This recipe couldn’t be deleted. Please try again.</Notice></div>}
    <section className="relative mb-8 min-h-[270px] overflow-hidden rounded-[2rem] border border-primary/10 bg-primary/5 md:min-h-[380px]">
      {recipe.image ? <img src={recipe.image} alt={recipe.name} data-testid={`img-recipe-detail-${id}`} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_8%,hsl(var(--accent)/.24),transparent_48%),linear-gradient(145deg,hsl(var(--primary)/.18),hsl(var(--background)))]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-foreground/15 to-transparent" />
      <div className="relative flex min-h-[270px] flex-col justify-end p-6 text-background md:min-h-[380px] md:p-10">
        <span className="mb-3 w-fit rounded-full border border-background/30 bg-background/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[.2em] backdrop-blur-sm">{recipe.category}</span>
        <h1 data-testid="text-recipe-detail-name" className="max-w-3xl font-serif text-4xl leading-tight md:text-6xl">{recipe.name}</h1>
        {recipe.sourceUrl && <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" data-testid="link-recipe-source" className="mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-background/90 underline decoration-background/40 underline-offset-4 hover:text-background">Original recipe <ArrowUpRight size={15} /></a>}
      </div>
    </section>
    {needsBackfill && <div className="paper-panel mb-7 flex flex-col justify-between gap-4 rounded-2xl border border-primary/20 p-5 sm:flex-row sm:items-center">
      <div><h2 className="font-serif text-xl">Fill in the details</h2><p className="mt-1 text-sm text-muted-foreground">Use this recipe’s source link to fill in any missing ingredients or method.</p></div>
      <button type="button" onClick={handleBackfill} disabled={backfill.isPending} data-testid="button-backfill-recipe" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{backfill.isPending ? <><LoaderCircle size={16} className="animate-spin" />Finding details…</> : <><RefreshCw size={15} />Fill from source</>}</button>
    </div>}
    <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
      <section className="paper-panel rounded-3xl border border-border/70 p-6 md:p-8">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-primary">Gather first</p><h2 className="mb-5 font-serif text-2xl">Ingredients</h2>
        {recipe.ingredients.length ? <ul className="divide-y divide-border/70">{recipe.ingredients.map((ingredient, index) => <li key={`${ingredient.name}-${index}`} data-testid={`text-detail-ingredient-${index}`} className="flex items-baseline justify-between gap-4 py-3 first:pt-0"><span className="text-sm">{ingredient.name}</span><span className="shrink-0 text-sm font-medium text-muted-foreground">{ingredient.quantity}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No ingredients have been added yet.</p>}
      </section>
      <section className="paper-panel rounded-3xl border border-border/70 p-6 md:p-8">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-primary">At the stove</p><h2 className="mb-5 font-serif text-2xl">Method</h2>
        {recipe.method ? <div data-testid="text-recipe-method" className="whitespace-pre-line text-sm leading-7 text-foreground/85">{recipe.method}</div> : <p className="text-sm text-muted-foreground">The method is waiting to be written down.</p>}
        {recipe.notes && <div className="mt-7 rounded-2xl bg-accent/5 p-4"><p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-accent">Kitchen notes</p><p data-testid="text-recipe-notes" className="whitespace-pre-line text-sm leading-relaxed">{recipe.notes}</p></div>}
      </section>
    </div>
    <div className="mt-8 flex justify-center"><ButtonLink href="/shopping-list" testId="link-detail-shopping-list" subtle><BookOpen size={16} />See this week’s shopping list</ButtonLink></div>
  </article>;
}
