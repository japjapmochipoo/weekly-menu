import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { getListRecipesQueryKey, useCreateRecipe, useExtractRecipeFromLink, useExtractRecipeFromScreenshots } from '@workspace/api-client-react';
import type { RecipeDraft, RecipeInput, RecipeScreenshotMimeType } from '@workspace/api-client-react';
import { ArrowLeft, Check, FileImage, Link2, LoaderCircle, Sparkles, X } from 'lucide-react';
import { ButtonLink, Notice, PageHeading } from '@/components/AppShell';
import { EditableRecipe, RecipeFields } from '@/components/RecipeFields';

type ImportMode = 'link' | 'screenshots';

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this image.'));
    reader.onerror = () => reject(new Error('Could not read this image.'));
    reader.readAsDataURL(file);
  });
}

export default function AddRecipe() {
  const [, setLocation] = useLocation();
  const client = useQueryClient();
  const createRecipe = useCreateRecipe();
  const extractLink = useExtractRecipeFromLink();
  const extractScreenshots = useExtractRecipeFromScreenshots();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ImportMode>('link');
  const [url, setUrl] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [draft, setDraft] = useState<EditableRecipe | null>(null);
  const [error, setError] = useState('');
  const extractionPending = extractLink.isPending || extractScreenshots.isPending;
  const supported = ['image/jpeg', 'image/png', 'image/webp'];

  const startReview = (recipe: RecipeDraft) => {
    setDraft({
      name: recipe.name ?? '',
      category: recipe.category ?? 'Chicken',
      sourceUrl: recipe.sourceUrl ?? (mode === 'link' ? url : null),
      image: recipe.image ?? null,
      ingredients: recipe.ingredients ?? [],
      method: recipe.method ?? '',
      notes: recipe.notes ?? '',
    });
    setError('');
  };
  const handleExtract = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      if (mode === 'link') {
        const extracted = await extractLink.mutateAsync({ data: { url } });
        startReview(extracted);
      } else {
        if (files.length === 0) { setError('Choose at least one screenshot to continue.'); return; }
        if (files.length > 5) { setError('Choose up to five screenshots.'); return; }
        const screenshots = await Promise.all(files.map(async (file) => ({
          mimeType: file.type as RecipeScreenshotMimeType,
          dataUrl: await readFile(file),
        })));
        const extracted = await extractScreenshots.mutateAsync({ data: { screenshots } });
        startReview(extracted);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t read that recipe. Try another source.');
    }
  };
  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft?.name.trim()) { setError('Give this recipe a name before saving.'); return; }
    const data: RecipeInput = { ...draft, name: draft.name.trim(), ingredients: draft.ingredients.filter((ingredient) => ingredient.name.trim()).map((item) => ({ name: item.name.trim(), quantity: item.quantity.trim() })) };
    createRecipe.mutate({ data }, {
      onSuccess: (recipe) => {
        client.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        setLocation(`/recipes/${recipe.id}`);
      },
      onError: (cause) => setError(cause instanceof Error ? cause.message : 'We couldn’t save this recipe. Please try again.'),
    });
  };
  const validFiles = (selected: File[]) => {
    const accepted = selected.filter((file) => supported.includes(file.type)).slice(0, 5);
    setFiles(accepted);
    if (accepted.length !== selected.length) setError('Only JPEG, PNG, or WebP screenshots are supported. Up to five images can be added.');
    else setError('');
  };

  return <div className="page-enter">
    <div className="mb-5"><ButtonLink href="/recipes" testId="link-back-to-recipes" subtle><ArrowLeft size={15} />Recipe book</ButtonLink></div>
    <PageHeading eyebrow="Keep a good one" title="Add a recipe" description="Bring a recipe in from the web or from the screenshots tucked in your camera roll." />
    {!draft ? <section className="paper-panel mx-auto max-w-3xl rounded-3xl border border-border/70 p-5 md:p-8">
      <div className="mb-7 grid grid-cols-2 rounded-2xl bg-primary/5 p-1.5">
        <button type="button" onClick={() => { setMode('link'); setError(''); }} aria-pressed={mode === 'link'} data-testid="button-mode-link" className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${mode === 'link' ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground'}`}><Link2 size={16} />Recipe URL</button>
        <button type="button" onClick={() => { setMode('screenshots'); setError(''); }} aria-pressed={mode === 'screenshots'} data-testid="button-mode-screenshots" className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${mode === 'screenshots' ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground'}`}><FileImage size={16} />Screenshots</button>
      </div>
      <form onSubmit={handleExtract} className="space-y-5">
        {mode === 'link' ? <label className="block space-y-2 text-sm font-semibold">Recipe webpage
          <input type="url" required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://your-favorite-recipe.com/…" className="field" data-testid="input-recipe-url" />
        </label> : <div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => validFiles(Array.from(event.target.files ?? []))} data-testid="input-recipe-screenshots" className="sr-only" />
          <button type="button" onClick={() => fileRef.current?.click()} data-testid="button-choose-screenshots" className="flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-primary/35 bg-primary/5 px-5 text-center transition-colors hover:bg-primary/10">
            <FileImage size={24} className="mb-3 text-primary" /><span className="font-semibold">Choose screenshots</span><span className="mt-1 text-xs text-muted-foreground">JPEG, PNG, or WebP · up to five images</span>
          </button>
          {files.length > 0 && <div className="mt-3 space-y-2">{files.map((file, index) => <div key={`${file.name}-${index}`} className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2 text-sm"><span className="truncate">{file.name}</span><button type="button" data-testid={`button-remove-screenshot-${index}`} onClick={() => setFiles(files.filter((_, i) => i !== index))} className="ml-3 rounded p-1 text-muted-foreground hover:text-destructive" aria-label={`Remove ${file.name}`}><X size={15} /></button></div>)}</div>}
        </div>}
        {error && <Notice>{error}</Notice>}
        <button type="submit" disabled={extractionPending || (mode === 'screenshots' && files.length === 0)} data-testid="button-extract-recipe" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition-all hover:shadow-md disabled:cursor-wait disabled:opacity-60">
          {extractionPending ? <><LoaderCircle className="animate-spin" size={17} /> Reading your recipe…</> : <><Sparkles size={17} />Find recipe details</>}
        </button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">We’ll prepare a first draft. You can review and change every detail before it’s saved.</p>
      </form>
    </section> : <section className="paper-panel mx-auto max-w-3xl rounded-3xl border border-border/70 p-5 md:p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div><p className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-primary">Draft ready</p><h2 className="font-serif text-2xl">Give it a final look</h2><p className="mt-1 text-sm text-muted-foreground">The extracted details are editable. Check quantities and steps before keeping them.</p></div>
        <button type="button" onClick={() => setDraft(null)} data-testid="button-start-over" className="rounded-xl p-2 text-muted-foreground hover:bg-primary/5 hover:text-foreground" aria-label="Start over"><X size={19} /></button>
      </div>
      {error && <div className="mb-5"><Notice>{error}</Notice></div>}
      <form onSubmit={handleSave} className="space-y-7">
        <RecipeFields value={draft} onChange={setDraft} />
        <button type="submit" disabled={createRecipe.isPending} data-testid="button-save-recipe" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground hover:shadow-md disabled:opacity-60">{createRecipe.isPending ? 'Saving recipe…' : <><Check size={17} />Save to recipe book</>}</button>
      </form>
    </section>}
  </div>;
}
