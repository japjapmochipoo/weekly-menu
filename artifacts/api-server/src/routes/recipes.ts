import { asc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  BackfillRecipeParams,
  BackfillRecipeResponse,
  CreateRecipeBody,
  CreateRecipeResponse,
  DeleteRecipeParams,
  ExtractRecipeFromLinkBody,
  ExtractRecipeFromLinkResponse,
  ExtractRecipeFromScreenshotsBody,
  ExtractRecipeFromScreenshotsResponse,
  GetRecipeParams,
  GetRecipeResponse,
  ListRecipesResponse,
  UpdateRecipeBody,
  UpdateRecipeParams,
  UpdateRecipeResponse,
} from "@workspace/api-zod";
import { db, recipesTable } from "@workspace/db";
import { extractRecipeFromScreenshots, extractRecipeFromUrl } from "../lib/recipe-extraction";
import { ensureDefaultRecipesSeeded } from "../lib/recipe-seeds";

const router: IRouter = Router();

function recipeIdFromParams(value: unknown): number | null {
  const parsed = typeof value === "object" && value !== null
    ? GetRecipeParams.safeParse(value)
    : null;
  if (!parsed?.success || !Number.isSafeInteger(parsed.data.id) || parsed.data.id < 1) return null;
  return parsed.data.id;
}

function isSafeWebUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

router.get("/recipes", async (req, res): Promise<void> => {
  await ensureDefaultRecipesSeeded();
  const recipes = await db
    .select()
    .from(recipesTable)
    .orderBy(asc(recipesTable.category), asc(recipesTable.name));
  res.json(ListRecipesResponse.parse(recipes));
});

router.get("/recipes/:id", async (req, res): Promise<void> => {
  const id = recipeIdFromParams(req.params);
  if (id === null) {
    res.status(400).json({ error: "Recipe ID must be a positive integer." });
    return;
  }
  const [recipe] = await db
    .select()
    .from(recipesTable)
    .where(eq(recipesTable.id, id))
    .limit(1);
  if (!recipe) {
    res.status(404).json({ error: "Recipe not found." });
    return;
  }
  res.json(GetRecipeResponse.parse(recipe));
});

router.post("/recipes", async (req, res): Promise<void> => {
  const parsed = CreateRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const recipeData = {
    ...parsed.data,
    name: parsed.data.name.trim(),
  };
  if (!recipeData.name) {
    res.status(400).json({ error: "Recipe name is required." });
    return;
  }
  if (!isSafeWebUrl(recipeData.sourceUrl) || !isSafeWebUrl(recipeData.image)) {
    res.status(400).json({ error: "Recipe and image links must use HTTP or HTTPS." });
    return;
  }

  try {
    const [recipe] = await db.insert(recipesTable).values(recipeData).returning();
    res.status(201).json(CreateRecipeResponse.parse(recipe));
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      res.status(409).json({ error: "A recipe with that name already exists in this category." });
      return;
    }
    throw error;
  }
});

router.patch("/recipes/:id", async (req, res): Promise<void> => {
  const id = recipeIdFromParams(req.params);
  if (id === null) {
    res.status(400).json({ error: "Recipe ID must be a positive integer." });
    return;
  }
  const parsed = UpdateRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData = {
    ...parsed.data,
    ...(parsed.data.name === undefined ? {} : { name: parsed.data.name.trim() }),
  };
  if (updateData.name !== undefined && !updateData.name) {
    res.status(400).json({ error: "Recipe name cannot be empty." });
    return;
  }
  if (
    !isSafeWebUrl(updateData.sourceUrl) ||
    !isSafeWebUrl(updateData.image)
  ) {
    res.status(400).json({ error: "Recipe and image links must use HTTP or HTTPS." });
    return;
  }

  try {
    const [recipe] = await db
      .update(recipesTable)
      .set(updateData)
      .where(eq(recipesTable.id, id))
      .returning();
    if (!recipe) {
      res.status(404).json({ error: "Recipe not found." });
      return;
    }
    res.json(UpdateRecipeResponse.parse(recipe));
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      res.status(409).json({ error: "A recipe with that name already exists in this category." });
      return;
    }
    throw error;
  }
});

router.delete("/recipes/:id", async (req, res): Promise<void> => {
  const params = DeleteRecipeParams.safeParse(req.params);
  if (!params.success || !Number.isSafeInteger(params.data.id) || params.data.id < 1) {
    res.status(400).json({ error: "Recipe ID must be a positive integer." });
    return;
  }
  await db.delete(recipesTable).where(eq(recipesTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/recipes/extract-link", async (req, res): Promise<void> => {
  const parsed = ExtractRecipeFromLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const draft = await extractRecipeFromUrl(parsed.data.url);
    res.json(ExtractRecipeFromLinkResponse.parse(draft));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not extract a recipe from that link.";
    req.log.warn({ err: error }, "Recipe link extraction failed");
    res.status(422).json({ error: message });
  }
});

router.post("/recipes/extract-screenshots", async (req, res): Promise<void> => {
  const parsed = ExtractRecipeFromScreenshotsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const draft = await extractRecipeFromScreenshots(parsed.data.screenshots);
    res.json(ExtractRecipeFromScreenshotsResponse.parse(draft));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read recipe details from those screenshots.";
    req.log.warn({ err: error }, "Recipe screenshot extraction failed");
    res.status(422).json({ error: message });
  }
});

router.post("/recipes/:id/backfill", async (req, res): Promise<void> => {
  const params = BackfillRecipeParams.safeParse(req.params);
  if (!params.success || !Number.isSafeInteger(params.data.id) || params.data.id < 1) {
    res.status(400).json({ error: "Recipe ID must be a positive integer." });
    return;
  }
  const [recipe] = await db
    .select()
    .from(recipesTable)
    .where(eq(recipesTable.id, params.data.id))
    .limit(1);
  if (!recipe) {
    res.status(404).json({ error: "Recipe not found." });
    return;
  }
  if (!recipe.sourceUrl) {
    res.status(400).json({ error: "Add a source URL before filling in recipe details." });
    return;
  }
  try {
    const draft = await extractRecipeFromUrl(recipe.sourceUrl);
    if (!draft.ingredients.length && !draft.method.trim()) {
      res.status(422).json({ error: "No ingredients or method were found at that link." });
      return;
    }
    const [updated] = await db
      .update(recipesTable)
      .set({
        ingredients: recipe.ingredients.length ? recipe.ingredients : draft.ingredients,
        method: recipe.method.trim() ? recipe.method : draft.method,
        image: recipe.image ?? draft.image,
        updatedAt: new Date(),
      })
      .where(eq(recipesTable.id, recipe.id))
      .returning();
    res.json(BackfillRecipeResponse.parse(updated));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not fill in this recipe.";
    req.log.warn({ err: error, recipeId: recipe.id }, "Recipe backfill failed");
    res.status(422).json({ error: message });
  }
});

export default router;
