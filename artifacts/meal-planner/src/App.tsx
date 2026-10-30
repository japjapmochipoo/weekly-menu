import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Home from '@/pages/Home';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AppShell } from '@/components/AppShell';
import RecipeLibrary from '@/pages/Recipes';
import AddRecipe from '@/pages/AddRecipe';
import RecipeDetail from '@/pages/RecipeDetail';
import EditRecipe from '@/pages/EditRecipe';
import ShoppingList from '@/pages/ShoppingList';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/recipes" component={RecipeLibrary} />
        <Route path="/add-recipe" component={AddRecipe} />
        <Route path="/recipes/:id/edit" component={EditRecipe} />
        <Route path="/recipes/:id" component={RecipeDetail} />
        <Route path="/shopping-list" component={ShoppingList} />
        <Route component={NotFound} />
      </Switch>
    </AppShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
