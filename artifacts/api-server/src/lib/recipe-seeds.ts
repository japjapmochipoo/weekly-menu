import { db, recipeSeedStateTable, recipesTable } from "@workspace/db";
import type { RecipeCategory } from "@workspace/db";

type RecipeSeed = {
  category: RecipeCategory;
  name: string;
  sourceUrl: string | null;
};

const defaultRecipes: RecipeSeed[] = [
  { category: "Chicken", name: "Air fryer chicken wings", sourceUrl: null },
  {
    category: "Chicken",
    name: "Chicken Shawarma",
    sourceUrl: "https://www.deliciousmagazine.co.uk/recipes/chicken-shawarma-kebabs/",
  },
  {
    category: "Chicken",
    name: "Chicken with pak choy and mushrooms - Alan's recipe",
    sourceUrl: null,
  },
  {
    category: "Chicken",
    name: "Pineapple Chicken",
    sourceUrl: "https://omnivorescookbook.com/pineapple-chicken/",
  },
  {
    category: "Chicken",
    name: "Salt and Pepper Chicken",
    sourceUrl: "https://omnivorescookbook.com/salt-and-pepper-chicken/",
  },
  {
    category: "Chicken",
    name: "Black Pepper Chicken",
    sourceUrl: "https://omnivorescookbook.com/black-pepper-chicken/",
  },
  {
    category: "Chicken",
    name: "Korean Fire Chicken",
    sourceUrl: "https://omnivorescookbook.com/korean-fire-chicken/",
  },
  {
    category: "Chicken",
    name: "String Bean Chicken",
    sourceUrl: "https://thewoksoflife.com/string-bean-chicken-stir-fry/",
  },
  {
    category: "Chicken",
    name: "Thai Basil Chicken",
    sourceUrl: "https://thewoksoflife.com/thai-basil-chicken-pad-krapow/",
  },
  {
    category: "Chicken",
    name: "Red Curry Chicken",
    sourceUrl: "https://thewoksoflife.com/red-curry-chicken/",
  },
  {
    category: "Chicken",
    name: "Quick Chicken Kiev",
    sourceUrl: "https://realfood.tesco.com/recipes/quick-chicken-kiev.html",
  },
  {
    category: "Chicken",
    name: "Dakgalbi",
    sourceUrl: "https://www.beyondkimchee.com/dak-galbi/",
  },
  {
    category: "Chicken",
    name: "Vietnamese Roasted Chicken",
    sourceUrl: "https://sundaynitedinner.com/2008/03/24/vietnamese-roasted-chicken-ga-ro-ti/",
  },
  { category: "Chicken", name: "Chicken Katsu Curry", sourceUrl: null },
  { category: "Chicken", name: "Jerk Chicken", sourceUrl: null },
  { category: "Chicken", name: "Quick Curry", sourceUrl: null },
  { category: "Meat", name: "Smash Burgers", sourceUrl: null },
  { category: "Meat", name: "Burritos", sourceUrl: null },
  { category: "Meat", name: "Lasagne", sourceUrl: null },
  { category: "Meat", name: "Sausage, Mash, Onion Gravy", sourceUrl: null },
  {
    category: "Meat",
    name: "Cha Siu",
    sourceUrl: "https://www.whats4eats.com/meats/char-siu-recipe",
  },
  { category: "Meat", name: "Steak and Chips", sourceUrl: null },
  { category: "Meat", name: "Bulgogi Beef", sourceUrl: null },
  { category: "Meat", name: "Cantonese Style Pork Belly", sourceUrl: null },
  {
    category: "Meat",
    name: "Spicy Pork Bulgogi - Jeyuk Bokkeum",
    sourceUrl: "https://www.beyondkimchee.com/spicy-korean-pork/",
  },
  { category: "Meat", name: "Kimchi Jjigae - Comic", sourceUrl: null },
  { category: "Meat", name: "Essential Cottage Pie", sourceUrl: null },
  {
    category: "Meat",
    name: "Doenjang Jjigae",
    sourceUrl: "http://www.beyondkimchee.com/beef-doenjang-jjigae/",
  },
  {
    category: "Meat",
    name: "Swedish Meatballs",
    sourceUrl: "http://www.thelondoner.me/2013/12/swedish-meatball-recipe.html",
  },
  {
    category: "Meat",
    name: "Mung Bean Bindaetteok",
    sourceUrl: "http://aeriskitchen.com/2012/07/kimchi-mung-bean-bindaetteok/",
  },
  {
    category: "Meat",
    name: "Cantonese Beef Rice Bowls",
    sourceUrl: "https://thewoksoflife.com/cantonese-beef-rice-bowls/",
  },
  { category: "Meat", name: "Hot Dogs", sourceUrl: null },
  { category: "Meat", name: "Phat Kaphrao - Street Food", sourceUrl: null },
  { category: "Meat", name: "Pasta Meatballs", sourceUrl: null },
  { category: "Meat", name: "Chinese Green Beans with Pork", sourceUrl: null },
  {
    category: "Meat",
    name: "Vietnamese Grilled Pork Patties - Bun Cha",
    sourceUrl: null,
  },
  {
    category: "Meat",
    name: "Steamed Eggs with Crispy Pork",
    sourceUrl: "https://thewoksoflife.com/steamed-eggs-with-crispy-pork/",
  },
  {
    category: "Meat",
    name: "Spicy Pork and Squid Stir-Fry",
    sourceUrl: "https://www.beyondkimchee.com/spicy-pork-and-squid-stir-fry/",
  },
  {
    category: "Meat",
    name: "Glazed Korean Meatballs",
    sourceUrl: "https://www.koreanbapsang.com/gogi-wanja-jorim-glazed-korean/",
  },
  {
    category: "Meat",
    name: "Spicy Cheesy Gochujang Spaghetti",
    sourceUrl: "https://ladyandpups.com/2013/09/13/spicy-cheesy-gochujang-spaghetti-eng/",
  },
  {
    category: "Meat",
    name: "Japanese Beef Curry",
    sourceUrl: "https://www.justonecookbook.com/japanese-beef-curry/",
  },
  {
    category: "Seafood",
    name: "Crispy Scallion Ginger Salmon",
    sourceUrl: "https://thewoksoflife.com/scallion-ginger-salmon/",
  },
  {
    category: "Seafood",
    name: "Salmon Bibimbap",
    sourceUrl: "https://thewoksoflife.com/salmon-bibimbap/",
  },
  {
    category: "Seafood",
    name: "Fish Finger Wraps",
    sourceUrl: "https://realfood.tesco.com/recipes/fish-finger-wraps.html",
  },
  { category: "Seafood", name: "Fish and Chips", sourceUrl: null },
  { category: "Seafood", name: "Soondubu Jjigae", sourceUrl: null },
  {
    category: "Seafood",
    name: "Chinese Shrimp Cakes",
    sourceUrl: "https://thewoksoflife.com/chinese-shrimp-cakes/",
  },
  {
    category: "Seafood",
    name: "Cod and Chorizo Stew",
    sourceUrl: "https://www.bbcgoodfood.com/recipes/cod-chorizo-stew",
  },
  {
    category: "Seafood",
    name: "Cantonese Scrambled Eggs and Shrimps",
    sourceUrl: "https://www.madewithlau.com/recipes/cantonese-scrambled-eggs",
  },
  { category: "Seafood", name: "Easy Fish Pie", sourceUrl: null },
  {
    category: "Seafood",
    name: "Scallops & Asparagus Stir-fry",
    sourceUrl: "https://www.madewithlau.com/recipes/scallops-and-asparagus",
  },
  {
    category: "Seafood",
    name: "Shrimp and Snow Pea Stir-Fry",
    sourceUrl: "https://www.madewithlau.com/recipes/shrimp-and-snow-pea-stir-fry",
  },
];

let seedPromise: Promise<void> | undefined;

export function ensureDefaultRecipesSeeded(): Promise<void> {
  seedPromise ??= db.transaction(async (transaction) => {
    const [seedState] = await transaction
      .insert(recipeSeedStateTable)
      .values({ key: "initial-meal-plan-recipes" })
      .onConflictDoNothing()
      .returning({ key: recipeSeedStateTable.key });

    if (!seedState) return;

    await transaction
      .insert(recipesTable)
      .values(
        defaultRecipes.map((recipe) => ({
          ...recipe,
          image: null,
          ingredients: [],
          method: "",
          notes: "",
        })),
      )
      .onConflictDoNothing({
        target: [recipesTable.name, recipesTable.category],
      });
  });

  return seedPromise;
}
