import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, UtensilsCrossed } from 'lucide-react';

type Dish = { name: string; url: string };

const mealLists: Record<string, Dish[]> = {
  "Chicken": [
    { name: "Air fryer chicken wings", url: "" },
    { name: "Chicken Shawarma", url: "https://www.deliciousmagazine.co.uk/recipes/chicken-shawarma-kebabs/" },
    { name: "Chicken with pak choy and mushrooms - Alan's recipe", url: "" },
    { name: "Pineapple Chicken", url: "https://omnivorescookbook.com/pineapple-chicken/" },
    { name: "Salt and Pepper Chicken", url: "https://omnivorescookbook.com/salt-and-pepper-chicken/" },
    { name: "Black Pepper Chicken", url: "https://omnivorescookbook.com/black-pepper-chicken/" },
    { name: "Korean Fire Chicken", url: "https://omnivorescookbook.com/korean-fire-chicken/" },
    { name: "String Bean Chicken", url: "https://thewoksoflife.com/string-bean-chicken-stir-fry/" },
    { name: "Thai Basil Chicken", url: "https://thewoksoflife.com/thai-basil-chicken-pad-krapow/" },
    { name: "Red Curry Chicken", url: "https://thewoksoflife.com/red-curry-chicken/" },
    { name: "Quick Chicken Kiev", url: "https://realfood.tesco.com/recipes/quick-chicken-kiev.html" },
    { name: "Dakgalbi", url: "https://www.beyondkimchee.com/dak-galbi/" },
    { name: "Vietnamese Roasted Chicken", url: "https://sundaynitedinner.com/2008/03/24/vietnamese-roasted-chicken-ga-ro-ti/" },
    { name: "Chicken Katsu Curry", url: "" },
    { name: "Jerk Chicken", url: "" },
    { name: "Quick Curry", url: "" },
  ],
  "Meat": [
    { name: "Smash Burgers", url: "" },
    { name: "Burritos", url: "" },
    { name: "Lasagne", url: "" },
    { name: "Sausage, Mash, Onion Gravy", url: "" },
    { name: "Cha Siu", url: "https://www.whats4eats.com/meats/char-siu-recipe" },
    { name: "Steak and Chips", url: "" },
    { name: "Bulgogi Beef", url: "" },
    { name: "Cantonese Style Pork Belly", url: "" },
    { name: "Spicy Pork Bulgogi - Jeyuk Bokkeum", url: "https://www.beyondkimchee.com/spicy-korean-pork/" },
    { name: "Kimchi Jjigae - Comic", url: "" },
    { name: "Essential Cottage Pie", url: "" },
    { name: "Doenjang Jjigae", url: "http://www.beyondkimchee.com/beef-doenjang-jjigae/" },
    { name: "Swedish Meatballs", url: "http://www.thelondoner.me/2013/12/swedish-meatball-recipe.html" },
    { name: "Mung Bean Bindaetteok", url: "http://aeriskitchen.com/2012/07/kimchi-mung-bean-bindaetteok/" },
    { name: "Cantonese Beef Rice Bowls", url: "https://thewoksoflife.com/cantonese-beef-rice-bowls/" },
    { name: "Hot Dogs", url: "" },
    { name: "Phat Kaphrao - Street Food", url: "" },
    { name: "Hot Dogs", url: "" },
    { name: "Pasta Meatballs", url: "" },
    { name: "Chinese Green Beans with Pork", url: "" },
    { name: "Vietnamese Grilled Pork Patties - Bun Cha", url: ""},
    { name: "Steamed Eggs with Crispy Pork", url: "https://thewoksoflife.com/steamed-eggs-with-crispy-pork/" },
    { name: "Spicy Pork and Squid Stir-Fry", url: "https://www.beyondkimchee.com/spicy-pork-and-squid-stir-fry/" },
    { name: "Glazed Korean Meatballs", url: "https://www.koreanbapsang.com/gogi-wanja-jorim-glazed-korean/" },
    { name: "Spicy Cheesy Gochujang Spaghetti", url: "https://ladyandpups.com/2013/09/13/spicy-cheesy-gochujang-spaghetti-eng/" },
    { name: "Japanese Beef Curry", url: "https://www.justonecookbook.com/japanese-beef-curry/" },
  ],
  "Seafood": [
    { name: "Crispy Scallion Ginger Salmon", url: "https://thewoksoflife.com/scallion-ginger-salmon/" },
    { name: "Salmon Bibimbap", url: "https://thewoksoflife.com/salmon-bibimbap/" },
    { name: "Fish Finger Wraps", url: "https://realfood.tesco.com/recipes/fish-finger-wraps.html" },
    { name: "Fish and Chips", url: "" },
    { name: "Soondubu Jjigae", url: "" },
    { name: "Chinese Shrimp Cakes", url: "https://thewoksoflife.com/chinese-shrimp-cakes/" },
    { name: "Soondubu Jjigae", url: "" },
    { name: "Cod and Chorizo Stew", url: "https://www.bbcgoodfood.com/recipes/cod-chorizo-stew" },
    { name: "Cantonese Scrambled Eggs and Shrimps", url: "https://www.madewithlau.com/recipes/cantonese-scrambled-eggs" },
    { name: "Easy Fish Pie", url: "" },
    { name: "Scallops & Asparagus Stir-fry", url: "https://www.madewithlau.com/recipes/scallops-and-asparagus" },
    { name: "Easy Fish Pie", url: "" },
    { name: "Shrimp and Snow Pea Stir-Fry", url: "https://www.madewithlau.com/recipes/shrimp-and-snow-pea-stir-fry" },
  ],
};

function getRandomItem(list: Dish[], exclude: string[] = []): Dish {
  const available = list.filter(item => !exclude.includes(item.name));
  if (available.length === 0) return list[Math.floor(Math.random() * list.length)];
  return available[Math.floor(Math.random() * available.length)];
}

function generateAll() {
  const plan: Record<string, [Dish, Dish]> = {};
  for (const cat in mealLists) {
    const item1 = getRandomItem(mealLists[cat]);
    const item2 = getRandomItem(mealLists[cat], [item1.name]);
    plan[cat] = [item1, item2];
  }
  return plan;
}

export default function Home() {
  const [currentPlan, setCurrentPlan] = useState<Record<string, [Dish, Dish]>>({});
  const [lastAction, setLastAction] = useState<'all' | 'single'>('all');
  const [isHoveringBtn, setIsHoveringBtn] = useState(false);

  useEffect(() => {
    setCurrentPlan(generateAll());
  }, []);

  const handleGenerateAll = () => {
    setLastAction('all');
    setCurrentPlan(generateAll());
  };

  const handleSwap = (cat: string, index: 0 | 1) => {
    setLastAction('single');
    setCurrentPlan(prev => {
      if (!prev[cat]) return prev;
      const pair = prev[cat];
      const other = pair[index === 0 ? 1 : 0];
      const newItem = getRandomItem(mealLists[cat], [pair[index].name, other.name]);
      const newPair = [...pair] as [Dish, Dish];
      newPair[index] = newItem;
      return { ...prev, [cat]: newPair };
    });
  };

  if (Object.keys(currentPlan).length === 0) return null;

  return (
    <div className="min-h-[100dvh] w-full bg-background font-sans p-4 md:p-8 lg:p-12 flex flex-col items-center selection:bg-primary/20 text-foreground overflow-x-hidden">
      <div className="max-w-5xl w-full mx-auto space-y-16">
        
        <header className="text-center space-y-6 pt-12 pb-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="w-20 h-20 mx-auto bg-primary/10 rounded-3xl flex items-center justify-center text-primary mb-8 shadow-sm border border-primary/20"
          >
            <UtensilsCrossed className="w-10 h-10 opacity-80" strokeWidth={1.5} />
          </motion.div>
          <h1 className="font-serif text-5xl md:text-7xl text-foreground tracking-tight text-balance leading-tight">
            The Weekly Menu
          </h1>
          <p className="text-muted-foreground font-medium text-lg md:text-xl max-w-lg mx-auto leading-relaxed">
            A quiet companion for deciding what to cook. No thinking, just eating.
          </p>
        </header>

        <div className="flex justify-center pb-8 relative z-10">
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98, y: 0 }}
            onHoverStart={() => setIsHoveringBtn(true)}
            onHoverEnd={() => setIsHoveringBtn(false)}
            data-testid="button-generate-plan"
            onClick={handleGenerateAll}
            className="group relative bg-primary text-primary-foreground font-serif px-10 py-5 rounded-2xl shadow-lg hover:shadow-xl hover:shadow-primary/20 transition-all font-medium text-2xl flex items-center gap-4 overflow-hidden"
          >
            <div className="absolute inset-0 bg-black/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
            <motion.div
              animate={{ rotate: isHoveringBtn ? 180 : 0 }}
              transition={{ duration: 0.4, ease: "backOut" }}
            >
              <RefreshCw className="w-6 h-6 relative z-10" />
            </motion.div>
            <span className="relative z-10 tracking-wide">Generate Full Plan</span>
          </motion.button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {Object.entries(mealLists).map(([cat, _], catIdx) => {
            const dishes = currentPlan[cat] || [{ name: "", url: "" }, { name: "", url: "" }];
            return (
              <motion.div
                key={cat}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: catIdx * 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                data-testid={`card-category-${catIdx}`}
                className="bg-card border border-card-border rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow relative group"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary/40 to-transparent opacity-60 rounded-t-3xl" />
                
                <h2 className="font-serif text-2xl text-card-foreground mb-8 pb-4 border-b border-border/60">
                  {cat}
                </h2>
                
                <div className="space-y-6">
                  {[0, 1].map((dishIdx) => (
                    <div key={dishIdx} className="flex items-center justify-between group/dish rounded-2xl p-4 -mx-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                      <div className="flex-1 overflow-hidden pr-4">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={dishes[dishIdx].name}
                            initial={{ opacity: 0, y: 10, filter: "blur(2px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            exit={{ opacity: 0, y: -10, filter: "blur(2px)" }}
                            transition={{ 
                              duration: 0.4, 
                              ease: "easeOut",
                              delay: lastAction === 'all' ? (catIdx * 2 + dishIdx) * 0.08 : 0
                            }}
                            data-testid={`text-dish-${catIdx}-${dishIdx}`}
                            className="block font-medium text-xl text-card-foreground/90 truncate"
                            title={dishes[dishIdx].name}
                          >
                            {dishes[dishIdx].url ? (
                              <a
                                href={dishes[dishIdx].url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-primary underline underline-offset-4 decoration-primary/40 hover:decoration-primary transition-colors"
                              >
                                {dishes[dishIdx].name}
                              </a>
                            ) : (
                              dishes[dishIdx].name
                            )}
                          </motion.span>
                        </AnimatePresence>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.15, rotate: 15 }}
                        whileTap={{ scale: 0.9, rotate: -15 }}
                        data-testid={`button-swap-${catIdx}-${dishIdx}`}
                        onClick={() => handleSwap(cat, dishIdx as 0 | 1)}
                        className="text-muted-foreground hover:text-primary transition-colors p-3 rounded-full hover:bg-primary/10 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        aria-label={`Swap ${dishes[dishIdx].name}`}
                      >
                        <RefreshCw className="w-5 h-5 opacity-70 group-hover/dish:opacity-100 transition-opacity" />
                      </motion.button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>
        
      </div>
    </div>
  );
}
