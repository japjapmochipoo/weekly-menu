import { createInsertSchema } from "drizzle-zod";
import {
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const recipeCategoryEnum = pgEnum("recipe_category", [
  "Chicken",
  "Meat",
  "Seafood",
]);

export type RecipeCategory = "Chicken" | "Meat" | "Seafood";

export type RecipeIngredient = {
  name: string;
  quantity: string;
};

export const recipesTable = pgTable(
  "recipes",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    category: recipeCategoryEnum("category").notNull(),
    sourceUrl: text("source_url"),
    image: text("image"),
    ingredients: jsonb("ingredients")
      .$type<RecipeIngredient[]>()
      .notNull()
      .default([]),
    method: text("method").notNull().default(""),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [unique("recipes_name_category_unique").on(table.name, table.category)],
);

export const recipeSeedStateTable = pgTable("recipe_seed_state", {
  key: text("key").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertRecipeSchema = createInsertSchema(recipesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Recipe = typeof recipesTable.$inferSelect;
export type NewRecipe = typeof recipesTable.$inferInsert;
