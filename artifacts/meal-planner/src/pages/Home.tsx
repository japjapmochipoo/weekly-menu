import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'wouter';
import { useListRecipes, getListRecipesQueryKey } from '@workspace/api-client-react';
import type { Recipe, RecipeCategory } from '@workspace/api-client-react';
import { ArrowRight, ClipboardList, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { ButtonLink, Notice } from '@/components/AppShell';

const categories: RecipeCategory[] = ['Chicken', 'Meat', 'Seafood'];
type MealPlan = Record<RecipeCategory, number[]>;
const blankPlan: MealPlan = { Chicken: [], Meat: [], Seafood: [] };

function samplePair(recipes: Recipe[], excluded: number[] = [], count = 2) {
  const pool = recipes.filter((recipe) => !excluded.includes(recipe.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((recipe) => recipe.id);
}

function generatePlan(recipes: Recipe[]): MealPlan {
  return categories.reduce((plan, category) => {
    plan[category] = samplePair(recipes.filter((recipe) => recipe.category === category));
    return plan;
  }, { ...blankPlan });
}

export default function Home() {
  const { data: recipes, isLoading, isError, refetch } = useListRecipes({ query: { queryKey: getListRecipesQueryKey() } });
  const [plan, setPlan] = useState<MealPlan>(blankPlan);
  const [lastAction, setLastAction] = useState<'all' | 'single'>('all');
  const [hovering, setHovering] = useState(false);
  const recipeList = useMemo(() => recipes ?? [], [recipes]);

  useEffect(() => {
    if (!recipes) return;
    const saved = localStorage.getItem('sunday-table-plan');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as MealPlan;
        const stillAvailable = categories.reduce((next, category) => {
          const categoryIds = new Set(recipes.filter((recipe) => recipe.category === category).map((recipe) => recipe.id));
          next[category] = (parsed[category] ?? []).filter((id) => categoryIds.has(id)).slice(0, 2);
          return next;
        }, { ...blankPlan });
        const needsFill = categories.some((category) => stillAvailable[category].length < Math.min(2, recipes.filter((r) => r.category === category).length));
        setPlan(needsFill ? generatePlan(recipes) : stillAvailable);
        return;
      } catch {
        localStorage.removeItem('sunday-table-plan');
      }
    }
    setPlan(generatePlan(recipes));
  }, [recipes]);

  useEffect(() => {
    if (categories.some((category) => plan[category].length)) localStorage.setItem('sunday-table-plan', JSON.stringify(plan));
  }, [plan]);

  const handleGenerate = () => {
    setLastAction('all');
    setPlan(generatePlan(recipeList));
  };
  const handleSwap = (category: RecipeCategory, index: number) => {
    setLastAction('single');
    setPlan((current) => {
      const currentPair = current[category];
      if (!currentPair[index]) return current;
      const nextId = samplePair(recipeList.filter((recipe) => recipe.category === category), currentPair, 1)[0];
      if (!nextId) return current;
      const nextPair = [...currentPair];
      nextPair[index] = nextId;
      return { ...current, [category]: nextPair };
    });
  };

  if (isLoading) return <div className="page-enter space-y-8" aria-label="Loading meal planner"><div className="mx-auto h-24 max-w-lg animate-pulse rounded-3xl bg-primary/10" /><div className="grid gap-6 md:grid-cols-3">{categories.map((category) => <div key={category} className="h-64 animate-pulse rounded-3xl border border-border/50 bg-card/60" />)}</div></div>;
  if (isError) return <div className="mx-auto max-w-2xl py-16"><Notice>We couldn’t open your recipe book. Check your connection and try again.</Notice><button onClick={() => refetch()} data-testid="button-retry-recipes" className="mt-4 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Try again</button></div>;

  return (
    <div className="page-enter">
      <section className="mb-10 overflow-hidden rounded-[2rem] border border-primary/15 bg-primary/5 px-6 py-9 md:px-10 md:py-12">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-background/80 text-primary"><UtensilsCrossed size={23} strokeWidth={1.6} /></div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[.24em] text-primary">A little less deciding</p>
            <h1 className="font-serif text-4xl leading-[1.08] tracking-tight md:text-6xl">The Weekly Menu</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">Six ideas from your own recipe book. Pick a favorite, swap a slot, and let the week take shape.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.025, y: -2 }} whileTap={{ scale: .98 }}
            onHoverStart={() => setHovering(true)} onHoverEnd={() => setHovering(false)}
            onClick={handleGenerate} data-testid="button-generate-plan"
            disabled={!recipeList.length}
            className="group inline-flex min-h-14 items-center justify-center gap-3 self-end rounded-2xl bg-primary px-6 py-4 font-serif text-lg font-semibold text-primary-foreground shadow-md transition-shadow hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <motion.span animate={{ rotate: hovering ? 180 : 0 }} transition={{ duration: .4 }}><RefreshCw size={19} /></motion.span>
            Generate Full Plan
          </motion.button>
        </div>
      </section>
      {recipeList.length === 0 ? (
        <div className="paper-panel rounded-3xl border border-border/70 px-6 py-12 text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-primary">Start your collection</p>
          <h2 className="font-serif text-3xl">A good week begins with one recipe.</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">Add recipes to your book, then we’ll draw two different ideas from each category.</p>
          <div className="mt-6 flex justify-center"><ButtonLink href="/add-recipe" testId="link-add-first-recipe">Add a recipe <ArrowRight size={16} /></ButtonLink></div>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Your six for the week</h2>
            <Link href="/shopping-list" data-testid="link-week-shopping-list" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ClipboardList size={17} />Shopping list</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {categories.map((category, categoryIndex) => {
              const picked = plan[category].map((id) => recipeList.find((recipe) => recipe.id === id)).filter((recipe): recipe is Recipe => Boolean(recipe));
              const available = recipeList.filter((recipe) => recipe.category === category);
              return (
                <motion.section key={category} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: categoryIndex * .08, duration: .45 }} data-testid={`card-category-${category.toLowerCase()}`} className="paper-panel relative rounded-3xl border border-border/70 p-6 md:p-7">
                  <div className="absolute left-6 right-6 top-0 h-1 rounded-b-full bg-primary/45" />
                  <div className="mb-5 flex items-end justify-between border-b border-border/70 pb-4">
                    <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-muted-foreground">Two ideas</p><h2 className="font-serif text-2xl">{category}</h2></div>
                    <span className="font-mono text-xs text-muted-foreground">{picked.length.toString().padStart(2, '0')} / 02</span>
                  </div>
                  <div className="space-y-2">
                    {[0, 1].map((slot) => {
                      const recipe = picked[slot];
                      return (
                        <div key={slot} className="flex min-h-[74px] items-center justify-between gap-2 rounded-2xl px-3 py-3 transition-colors hover:bg-primary/5">
                          <div className="min-w-0 flex-1">
                            <AnimatePresence mode="wait">
                              {recipe ? <motion.div key={recipe.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .22 }}>
                                <Link href={`/recipes/${recipe.id}`} data-testid={`link-planned-recipe-${recipe.id}`} className="block truncate font-medium leading-snug hover:text-primary hover:underline hover:underline-offset-4">{recipe.name}</Link>
                                <p className="mt-1 text-xs text-muted-foreground">{recipe.sourceUrl ? 'Saved from a recipe link' : 'From your recipe book'}</p>
                              </motion.div> : <p className="text-sm italic text-muted-foreground">Add another {category.toLowerCase()} recipe</p>}
                            </AnimatePresence>
                          </div>
                          <button type="button" disabled={!recipe || available.length <= picked.length} onClick={() => handleSwap(category, slot)} data-testid={`button-swap-${category.toLowerCase()}-${slot}`} aria-label={`Swap ${recipe?.name ?? category}`} className="rounded-full p-2.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"><RefreshCw size={17} /></button>
                        </div>
                      );
                    })}
                  </div>
                  {available.length < 2 && <p className="mt-3 rounded-xl bg-accent/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground">Add one more recipe in this category to fill both picks.</p>}
                </motion.section>
              );
            })}
          </div>
        </>
      )}
      <div className="mt-7 flex justify-center"><ButtonLink href="/recipes" testId="link-open-recipe-library" subtle>Browse your recipe book <ArrowRight size={15} /></ButtonLink></div>
    </div>
  );
}
