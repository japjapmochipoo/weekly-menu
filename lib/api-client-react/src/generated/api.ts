import {
  useMutation,
  useQuery
} from '@tanstack/react-query';
import type {
  MutationFunction,
  QueryFunction,
  QueryKey,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult
} from '@tanstack/react-query';

import type {
  HealthStatus,
  Recipe,
  RecipeDraft,
  RecipeInput,
  RecipeLinkInput,
  RecipeScreenshotsInput,
  RecipeUpdate
} from './api.schemas';

import { customFetch } from '../custom-fetch';
import { defaultRecipes } from '../default-recipes';
import type { ErrorType, BodyType } from '../custom-fetch';

type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];

const STORAGE_KEY = 'sunday-table-recipes';
const SEEDED_KEY = 'sunday-table-recipes-seeded';

// The static build has no server, so the recipe book lives in localStorage and
// starts empty — which left "Generate Full Plan" permanently disabled. Seed the
// default recipes once (like the server does), and never again, so a user who
// deletes recipes doesn't get them back.
function seedDefaultRecipesOnce(): void {
  try {
    if (localStorage.getItem(SEEDED_KEY)) return;
    localStorage.setItem(SEEDED_KEY, '1');
    if (localStorage.getItem(STORAGE_KEY)) return;
    const now = new Date().toISOString();
    const seeded: Recipe[] = defaultRecipes.map((seed, index) => ({
      id: index + 1,
      name: seed.name,
      category: seed.category,
      sourceUrl: seed.sourceUrl,
      image: null,
      ingredients: [],
      method: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // Storage unavailable (private mode, quota) — fall back to an empty book.
  }
}

function readStoredRecipes(): Recipe[] {
  seedDefaultRecipesOnce();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredRecipes(recipes: Recipe[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // Ignore storage quota errors
  }
}

function titleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] ?? '';
    const cleaned = last.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim();
    if (!cleaned) return 'Saved Recipe';
    return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
  } catch {
    return 'Saved Recipe';
  }
}

const withQueryKey = <T extends object, K>(query: T, queryKey: K): T & { queryKey: K } => {
  const result = { queryKey } as T & { queryKey: K };
  for (const key of Object.keys(query)) {
    if (key === 'queryKey') continue;
    Object.defineProperty(result, key, {
      enumerable: true,
      configurable: true,
      get: () => (query as Record<string, unknown>)[key],
    });
  }
  return result;
};

export const getHealthCheckUrl = () => `/api/healthz`;

export const healthCheck = async (_options?: Parameters<typeof customFetch>[1]): Promise<HealthStatus> => {
  return { status: 'ok' };
};

export const getHealthCheckQueryKey = () => [`/api/healthz`] as const;

export const getHealthCheckQueryOptions = <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
) => {
  const { query: queryOptions, request: requestOptions } = options ?? {};
  const queryKey = queryOptions?.queryKey ?? getHealthCheckQueryKey();
  const queryFn: QueryFunction<Awaited<ReturnType<typeof healthCheck>>> = ({ signal }) => healthCheck({ signal, ...requestOptions });
  return { queryKey, queryFn, ...queryOptions } as UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & { queryKey: QueryKey };
};

export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;

export function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryOptions = getHealthCheckQueryOptions(options);
  const query = useQuery(queryOptions) as UseQueryResult<TData, TError> & { queryKey: QueryKey };
  return withQueryKey(query, queryOptions.queryKey);
}

export const getListRecipesUrl = () => `/api/recipes`;

export const listRecipes = async (_options?: Parameters<typeof customFetch>[1]): Promise<Recipe[]> => {
  return readStoredRecipes();
};

export const getListRecipesQueryKey = () => [`/api/recipes`] as const;

export const getListRecipesQueryOptions = <TData = Awaited<ReturnType<typeof listRecipes>>, TError = ErrorType<unknown>>(
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof listRecipes>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
) => {
  const { query: queryOptions, request: requestOptions } = options ?? {};
  const queryKey = queryOptions?.queryKey ?? getListRecipesQueryKey();
  const queryFn: QueryFunction<Awaited<ReturnType<typeof listRecipes>>> = ({ signal }) => listRecipes({ signal, ...requestOptions });
  return { queryKey, queryFn, ...queryOptions } as UseQueryOptions<Awaited<ReturnType<typeof listRecipes>>, TError, TData> & { queryKey: QueryKey };
};

export type ListRecipesQueryResult = NonNullable<Awaited<ReturnType<typeof listRecipes>>>;
export type ListRecipesQueryError = ErrorType<unknown>;

export function useListRecipes<TData = Awaited<ReturnType<typeof listRecipes>>, TError = ErrorType<unknown>>(
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof listRecipes>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryOptions = getListRecipesQueryOptions(options);
  const query = useQuery(queryOptions) as UseQueryResult<TData, TError> & { queryKey: QueryKey };
  return withQueryKey(query, queryOptions.queryKey);
}

export const getCreateRecipeUrl = () => `/api/recipes`;

export const createRecipe = async (recipeInput: RecipeInput, _options?: Parameters<typeof customFetch>[1]): Promise<Recipe> => {
  const recipes = readStoredRecipes();
  const nextId = recipes.length ? Math.max(...recipes.map((r) => r.id)) + 1 : 1;
  const now = new Date().toISOString();
  const created: Recipe = {
    id: nextId,
    name: recipeInput.name,
    category: recipeInput.category,
    sourceUrl: recipeInput.sourceUrl ?? null,
    image: recipeInput.image ?? null,
    ingredients: recipeInput.ingredients ?? [],
    method: recipeInput.method ?? '',
    notes: recipeInput.notes ?? '',
    createdAt: now,
    updatedAt: now,
  };
  writeStoredRecipes([...recipes, created]);
  return created;
};

export const getCreateRecipeMutationOptions = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof createRecipe>>, TError, { data: BodyType<RecipeInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof createRecipe>>, TError, { data: BodyType<RecipeInput> }, TContext> => {
  const mutationKey = ['createRecipe'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRecipe>>, { data: BodyType<RecipeInput> }> = (props) => {
    const { data } = props ?? {};
    return createRecipe(data, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type CreateRecipeMutationResult = NonNullable<Awaited<ReturnType<typeof createRecipe>>>;
export type CreateRecipeMutationBody = BodyType<RecipeInput>;
export type CreateRecipeMutationError = ErrorType<unknown>;

export const useCreateRecipe = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof createRecipe>>, TError, { data: BodyType<RecipeInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof createRecipe>>, TError, { data: BodyType<RecipeInput> }, TContext> => {
  return useMutation(getCreateRecipeMutationOptions(options));
};

export const getExtractRecipeFromLinkUrl = () => `/api/recipes/extract-link`;

export const extractRecipeFromLink = async (recipeLinkInput: RecipeLinkInput, _options?: Parameters<typeof customFetch>[1]): Promise<RecipeDraft> => {
  return {
    name: titleFromUrl(recipeLinkInput.url),
    category: 'Chicken',
    sourceUrl: recipeLinkInput.url,
    image: null,
    ingredients: [],
    method: '',
    notes: '',
  };
};

export const getExtractRecipeFromLinkMutationOptions = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromLink>>, TError, { data: BodyType<RecipeLinkInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromLink>>, TError, { data: BodyType<RecipeLinkInput> }, TContext> => {
  const mutationKey = ['extractRecipeFromLink'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof extractRecipeFromLink>>, { data: BodyType<RecipeLinkInput> }> = (props) => {
    const { data } = props ?? {};
    return extractRecipeFromLink(data, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type ExtractRecipeFromLinkMutationResult = NonNullable<Awaited<ReturnType<typeof extractRecipeFromLink>>>;
export type ExtractRecipeFromLinkMutationBody = BodyType<RecipeLinkInput>;
export type ExtractRecipeFromLinkMutationError = ErrorType<void>;

export const useExtractRecipeFromLink = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromLink>>, TError, { data: BodyType<RecipeLinkInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof extractRecipeFromLink>>, TError, { data: BodyType<RecipeLinkInput> }, TContext> => {
  return useMutation(getExtractRecipeFromLinkMutationOptions(options));
};

export const getExtractRecipeFromScreenshotsUrl = () => `/api/recipes/extract-screenshots`;

export const extractRecipeFromScreenshots = async (recipeScreenshotsInput: RecipeScreenshotsInput, _options?: Parameters<typeof customFetch>[1]): Promise<RecipeDraft> => {
  return {
    name: '',
    category: 'Chicken',
    sourceUrl: null,
    image: recipeScreenshotsInput.screenshots[0]?.dataUrl ?? null,
    ingredients: [],
    method: '',
    notes: '',
  };
};

export const getExtractRecipeFromScreenshotsMutationOptions = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>, TError, { data: BodyType<RecipeScreenshotsInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>, TError, { data: BodyType<RecipeScreenshotsInput> }, TContext> => {
  const mutationKey = ['extractRecipeFromScreenshots'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>, { data: BodyType<RecipeScreenshotsInput> }> = (props) => {
    const { data } = props ?? {};
    return extractRecipeFromScreenshots(data, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type ExtractRecipeFromScreenshotsMutationResult = NonNullable<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>>;
export type ExtractRecipeFromScreenshotsMutationBody = BodyType<RecipeScreenshotsInput>;
export type ExtractRecipeFromScreenshotsMutationError = ErrorType<void>;

export const useExtractRecipeFromScreenshots = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>, TError, { data: BodyType<RecipeScreenshotsInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof extractRecipeFromScreenshots>>, TError, { data: BodyType<RecipeScreenshotsInput> }, TContext> => {
  return useMutation(getExtractRecipeFromScreenshotsMutationOptions(options));
};

export const getGetRecipeUrl = (id: number) => `/api/recipes/${id}`;

export const getRecipe = async (id: number, _options?: Parameters<typeof customFetch>[1]): Promise<Recipe> => {
  const found = readStoredRecipes().find((r) => r.id === id);
  if (!found) {
    throw new Error(`Recipe ${id} not found`);
  }
  return found;
};

export const getGetRecipeQueryKey = (id: number) => [`/api/recipes/${id}`] as const;

export const getGetRecipeQueryOptions = <TData = Awaited<ReturnType<typeof getRecipe>>, TError = ErrorType<void>>(
  id: number,
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof getRecipe>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
) => {
  const { query: queryOptions, request: requestOptions } = options ?? {};
  const queryKey = queryOptions?.queryKey ?? getGetRecipeQueryKey(id);
  const queryFn: QueryFunction<Awaited<ReturnType<typeof getRecipe>>> = ({ signal }) => getRecipe(id, { signal, ...requestOptions });
  return { queryKey, queryFn, enabled: id !== null && id !== undefined, ...queryOptions } as UseQueryOptions<Awaited<ReturnType<typeof getRecipe>>, TError, TData> & { queryKey: QueryKey };
};

export type GetRecipeQueryResult = NonNullable<Awaited<ReturnType<typeof getRecipe>>>;
export type GetRecipeQueryError = ErrorType<void>;

export function useGetRecipe<TData = Awaited<ReturnType<typeof getRecipe>>, TError = ErrorType<void>>(
  id: number,
  options?: { query?: UseQueryOptions<Awaited<ReturnType<typeof getRecipe>>, TError, TData>; request?: SecondParameter<typeof customFetch> }
): UseQueryResult<TData, TError> & { queryKey: QueryKey } {
  const queryOptions = getGetRecipeQueryOptions(id, options);
  const query = useQuery(queryOptions) as UseQueryResult<TData, TError> & { queryKey: QueryKey };
  return withQueryKey(query, queryOptions.queryKey);
}

export const getUpdateRecipeUrl = (id: number) => `/api/recipes/${id}`;

export const updateRecipe = async (id: number, recipeUpdate: RecipeUpdate, _options?: Parameters<typeof customFetch>[1]): Promise<Recipe> => {
  const recipes = readStoredRecipes();
  const index = recipes.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Recipe ${id} not found`);
  }
  const existing = recipes[index];
  const updated: Recipe = {
    ...existing,
    ...(recipeUpdate.name !== undefined ? { name: recipeUpdate.name } : {}),
    ...(recipeUpdate.category !== undefined ? { category: recipeUpdate.category } : {}),
    ...(recipeUpdate.sourceUrl !== undefined ? { sourceUrl: recipeUpdate.sourceUrl } : {}),
    ...(recipeUpdate.image !== undefined ? { image: recipeUpdate.image } : {}),
    ...(recipeUpdate.ingredients !== undefined ? { ingredients: recipeUpdate.ingredients } : {}),
    ...(recipeUpdate.method !== undefined ? { method: recipeUpdate.method } : {}),
    ...(recipeUpdate.notes !== undefined ? { notes: recipeUpdate.notes } : {}),
    updatedAt: new Date().toISOString(),
  };
  const next = [...recipes];
  next[index] = updated;
  writeStoredRecipes(next);
  return updated;
};

export const getUpdateRecipeMutationOptions = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateRecipe>>, TError, { id: number; data: BodyType<RecipeUpdate> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof updateRecipe>>, TError, { id: number; data: BodyType<RecipeUpdate> }, TContext> => {
  const mutationKey = ['updateRecipe'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateRecipe>>, { id: number; data: BodyType<RecipeUpdate> }> = (props) => {
    const { id, data } = props ?? {};
    return updateRecipe(id, data, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type UpdateRecipeMutationResult = NonNullable<Awaited<ReturnType<typeof updateRecipe>>>;
export type UpdateRecipeMutationBody = BodyType<RecipeUpdate>;
export type UpdateRecipeMutationError = ErrorType<unknown>;

export const useUpdateRecipe = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateRecipe>>, TError, { id: number; data: BodyType<RecipeUpdate> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof updateRecipe>>, TError, { id: number; data: BodyType<RecipeUpdate> }, TContext> => {
  return useMutation(getUpdateRecipeMutationOptions(options));
};

export const getDeleteRecipeUrl = (id: number) => `/api/recipes/${id}`;

export const deleteRecipe = async (id: number, _options?: Parameters<typeof customFetch>[1]): Promise<void> => {
  const recipes = readStoredRecipes();
  writeStoredRecipes(recipes.filter((r) => r.id !== id));
};

export const getDeleteRecipeMutationOptions = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteRecipe>>, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof deleteRecipe>>, TError, { id: number }, TContext> => {
  const mutationKey = ['deleteRecipe'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof deleteRecipe>>, { id: number }> = (props) => {
    const { id } = props ?? {};
    return deleteRecipe(id, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type DeleteRecipeMutationResult = NonNullable<Awaited<ReturnType<typeof deleteRecipe>>>;
export type DeleteRecipeMutationError = ErrorType<unknown>;

export const useDeleteRecipe = <TError = ErrorType<unknown>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteRecipe>>, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof deleteRecipe>>, TError, { id: number }, TContext> => {
  return useMutation(getDeleteRecipeMutationOptions(options));
};

export const getBackfillRecipeUrl = (id: number) => `/api/recipes/${id}/backfill`;

export const backfillRecipe = async (id: number, _options?: Parameters<typeof customFetch>[1]): Promise<Recipe> => {
  return getRecipe(id);
};

export const getBackfillRecipeMutationOptions = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof backfillRecipe>>, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationOptions<Awaited<ReturnType<typeof backfillRecipe>>, TError, { id: number }, TContext> => {
  const mutationKey = ['backfillRecipe'];
  const { mutation: mutationOptions, request: requestOptions } = options
    ? options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey
      ? options
      : { ...options, mutation: { ...options.mutation, mutationKey } }
    : { mutation: { mutationKey }, request: undefined };

  const mutationFn: MutationFunction<Awaited<ReturnType<typeof backfillRecipe>>, { id: number }> = (props) => {
    const { id } = props ?? {};
    return backfillRecipe(id, requestOptions);
  };

  return { mutationFn, ...mutationOptions };
};

export type BackfillRecipeMutationResult = NonNullable<Awaited<ReturnType<typeof backfillRecipe>>>;
export type BackfillRecipeMutationError = ErrorType<void>;

export const useBackfillRecipe = <TError = ErrorType<void>, TContext = unknown>(
  options?: { mutation?: UseMutationOptions<Awaited<ReturnType<typeof backfillRecipe>>, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Awaited<ReturnType<typeof backfillRecipe>>, TError, { id: number }, TContext> => {
  return useMutation(getBackfillRecipeMutationOptions(options));
};
