import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'wouter';
import { getGetRecipeQueryKey, getListRecipesQueryKey, useGetRecipe, useUpdateRecipe } from '@workspace/api-client-react';
import type { RecipeUpdate } from '@workspace/api-client-react';
import { ArrowLeft, Check } from 'lucide-react';
import { Notice, PageHeading } from '@/components/AppShell';
import { RecipeFields, type EditableRecipe } from '@/components/RecipeFields';

export default function EditRecipe() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const client = useQueryClient();
  const { data: recipe, isLoading, isError, refetch } = useGetRecipe(id, { query: { enabled: Number.isFinite(id) && id > 0, queryKey: getGetRecipeQueryKey(id) } });
  const updateRecipe = useUpdateRecipe();
  const [value, setValue] = useState<EditableRecipe | null>(null);
  const [error, setError] = useState('');
  const initializedId = useRef<number | null>(null);

  useEffect(() => {
    if (recipe && initializedId.current !== recipe.id) {
      initializedId.current = recipe.id;
      setValue({ name: recipe.name, category: recipe.category, sourceUrl: recipe.sourceUrl, image: recipe.image, ingredients: recipe.ingredients, method: recipe.method, notes: recipe.notes });
    }
  }, [recipe]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value || !value.name.trim()) { setError('Give this recipe a name before saving.'); return; }
    const data: RecipeUpdate = { ...value, name: value.name.trim(), ingredients: value.ingredients.filter((item) => item.name.trim()).map((item) => ({ name: item.name.trim(), quantity: item.quantity.trim() })) };
    updateRecipe.mutate({ id, data }, {
      onSuccess: (updated) => {
        client.setQueryData(getGetRecipeQueryKey(id), updated);
        client.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        setLocation(`/recipes/${id}`);
      },
      onError: (cause) => setError(cause instanceof Error ? cause.message : 'We couldn’t update this recipe. Try again.'),
    });
  };

  if (isLoading) return <div className="space-y-5"><div className="h-12 animate-pulse rounded-2xl bg-primary/10" /><div className="h-[560px] animate-pulse rounded-3xl bg-primary/10" /></div>;
  if (isError || !recipe) return <div><Notice>We couldn’t load the recipe to edit.</Notice><button type="button" onClick={() => refetch()} data-testid="button-retry-edit-recipe" className="mt-4 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">Try again</button></div>;

  return <div className="page-enter">
    <Link href={`/recipes/${id}`} data-testid="link-back-to-detail" className="mb-5 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold hover:border-primary/40 hover:text-primary"><ArrowLeft size={15} />Back to recipe</Link>
    <PageHeading eyebrow="Make it yours" title="Edit recipe" description="Change any detail and keep the version that belongs in your kitchen." />
    <form onSubmit={submit} className="paper-panel mx-auto max-w-3xl space-y-7 rounded-3xl border border-border/70 p-5 md:p-8">
      {error && <Notice>{error}</Notice>}
      <RecipeFields value={value ?? { name: recipe.name, category: recipe.category, sourceUrl: recipe.sourceUrl, image: recipe.image, ingredients: recipe.ingredients, method: recipe.method, notes: recipe.notes }} onChange={setValue} />
      <button type="submit" disabled={updateRecipe.isPending || !value} data-testid="button-update-recipe" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground hover:shadow-md disabled:opacity-60">{updateRecipe.isPending ? 'Saving changes…' : <><Check size={17} />Save changes</>}</button>
    </form>
  </div>;
}
