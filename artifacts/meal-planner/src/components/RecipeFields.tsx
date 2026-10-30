import type { RecipeDraft, RecipeIngredient, RecipeCategory } from '@workspace/api-client-react';
import { Plus, Trash2 } from 'lucide-react';

export type EditableRecipe = Pick<RecipeDraft, 'name' | 'category' | 'sourceUrl' | 'image' | 'ingredients' | 'method' | 'notes'>;

export const emptyRecipe: EditableRecipe = {
  name: '',
  category: 'Chicken',
  sourceUrl: null,
  image: null,
  ingredients: [],
  method: '',
  notes: '',
};

export function RecipeFields({ value, onChange }: {
  value: EditableRecipe;
  onChange: (next: EditableRecipe) => void;
}) {
  const set = <K extends keyof EditableRecipe>(key: K, next: EditableRecipe[K]) => onChange({ ...value, [key]: next });
  const updateIngredient = (index: number, field: keyof RecipeIngredient, next: string) => {
    const ingredients = value.ingredients.map((item, i) => i === index ? { ...item, [field]: next } : item);
    set('ingredients', ingredients);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
        <label className="space-y-2 text-sm font-semibold">Recipe name
          <input className="field" data-testid="input-recipe-name" value={value.name} onChange={(event) => set('name', event.target.value)} placeholder="A dish worth keeping" required />
        </label>
        <label className="space-y-2 text-sm font-semibold">Category
          <select className="field" data-testid="input-recipe-category" value={value.category} onChange={(event) => set('category', event.target.value as RecipeCategory)}>
            <option>Chicken</option><option>Meat</option><option>Seafood</option>
          </select>
        </label>
      </div>
      <label className="block space-y-2 text-sm font-semibold">Source link
        <input className="field" data-testid="input-recipe-source" type="url" value={value.sourceUrl ?? ''} onChange={(event) => set('sourceUrl', event.target.value || null)} placeholder="https://…" />
      </label>
      <label className="block space-y-2 text-sm font-semibold">Image URL
        <input className="field" data-testid="input-recipe-image" type="url" value={value.image ?? ''} onChange={(event) => set('image', event.target.value || null)} placeholder="Optional image address" />
      </label>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div><h2 className="font-serif text-xl">Ingredients</h2><p className="text-xs text-muted-foreground">Add the quantity as you want to see it on your list.</p></div>
          <button type="button" data-testid="button-add-ingredient" onClick={() => set('ingredients', [...value.ingredients, { name: '', quantity: '' }])} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/5"><Plus size={16} /> Add ingredient</button>
        </div>
        <div className="space-y-2">
          {value.ingredients.map((ingredient, index) => (
            <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input className="field" aria-label={`Ingredient ${index + 1}`} data-testid={`input-ingredient-name-${index}`} value={ingredient.name} onChange={(event) => updateIngredient(index, 'name', event.target.value)} placeholder="Ingredient" />
              <input className="field" aria-label={`Quantity ${index + 1}`} data-testid={`input-ingredient-quantity-${index}`} value={ingredient.quantity} onChange={(event) => updateIngredient(index, 'quantity', event.target.value)} placeholder="Quantity" />
              <button type="button" data-testid={`button-remove-ingredient-${index}`} onClick={() => set('ingredients', value.ingredients.filter((_, i) => i !== index))} className="rounded-xl p-3 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Remove ingredient"><Trash2 size={17} /></button>
            </div>
          ))}
          {value.ingredients.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">No ingredients yet. Add them one at a time.</p>}
        </div>
      </section>
      <label className="block space-y-2 text-sm font-semibold">Method
        <textarea className="field min-h-36 resize-y" data-testid="input-recipe-method" value={value.method} onChange={(event) => set('method', event.target.value)} placeholder="Write the steps, one thought at a time." />
      </label>
      <label className="block space-y-2 text-sm font-semibold">Notes
        <textarea className="field min-h-24 resize-y" data-testid="input-recipe-notes" value={value.notes} onChange={(event) => set('notes', event.target.value)} placeholder="Adjustments, serving ideas, or who loved it…" />
      </label>
    </div>
  );
}
