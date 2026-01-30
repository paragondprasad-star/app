import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Users, ChefHat, Heart, Calendar, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RecipeDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, getAuthHeaders, setShowAuth } = useAuth();
  const [recipe, setRecipe] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecipe();
    if (user) {
      checkIfFavorite();
    }
  }, [id, user]);

  const fetchRecipe = async () => {
    try {
      const response = await axios.get(`${API}/recipes/${id}`);
      setRecipe(response.data);
    } catch (error) {
      console.error('Failed to fetch recipe:', error);
      toast.error('Recipe not found');
      navigate('/recipes');
    } finally {
      setLoading(false);
    }
  };

  const checkIfFavorite = async () => {
    try {
      const response = await axios.get(`${API}/user/favorites`, {
        headers: getAuthHeaders()
      });
      const favoriteIds = response.data.map(r => r.id);
      setIsFavorite(favoriteIds.includes(id));
    } catch (error) {
      console.error('Failed to check favorites:', error);
    }
  };

  const toggleFavorite = async () => {
    if (!user) {
      setShowAuth(true);
      return;
    }

    try {
      if (isFavorite) {
        await axios.delete(`${API}/user/favorites/${id}`, {
          headers: getAuthHeaders()
        });
        setIsFavorite(false);
        toast.success('Removed from favorites');
      } else {
        await axios.post(`${API}/user/favorites`, { recipe_id: id }, {
          headers: getAuthHeaders()
        });
        setIsFavorite(true);
        toast.success('Added to favorites');
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      toast.error('Failed to update favorites');
    }
  };

  const addToShoppingList = async () => {
    if (!user) {
      setShowAuth(true);
      return;
    }

    try {
      for (const ingredient of recipe.ingredients) {
        await axios.post(`${API}/user/shopping-list`, { item: ingredient }, {
          headers: getAuthHeaders()
        });
      }
      toast.success('Ingredients added to shopping list');
    } catch (error) {
      console.error('Failed to add to shopping list:', error);
      toast.error('Failed to add ingredients');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <p className="text-stone-500">Loading recipe...</p>
        </div>
      </div>
    );
  }

  if (!recipe) return null;

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header Image */}
        <div className="rounded-3xl overflow-hidden shadow-xl mb-8 h-96" data-testid="recipe-detail-image">
          <img
            src={recipe.image}
            alt={recipe.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Recipe Info */}
        <div className="bg-white rounded-2xl p-8 mb-6 border border-stone-200">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Badge className="bg-accent text-accent-foreground rounded-full" data-testid="recipe-detail-cuisine">
                  {recipe.cuisine}
                </Badge>
                <Badge variant="outline" className="rounded-full">
                  {recipe.category}
                </Badge>
              </div>
              <h1 className="font-heading font-bold text-5xl text-stone-900 mb-4" data-testid="recipe-detail-name">
                {recipe.name}
              </h1>
              <p className="text-lg text-stone-600" data-testid="recipe-detail-description">{recipe.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-stone-700 mb-6">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <span className="font-medium">Prep: {recipe.prep_time} min</span>
            </div>
            <div className="flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-primary" />
              <span className="font-medium">Cook: {recipe.cook_time} min</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span className="font-medium">{recipe.servings} servings</span>
            </div>
          </div>

          {recipe.dietary && recipe.dietary.length > 0 && (
            <div className="flex gap-2 mb-6 flex-wrap">
              {recipe.dietary.map((diet, idx) => (
                <Badge key={idx} className="bg-secondary text-secondary-foreground rounded-full">
                  {diet}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={toggleFavorite}
              variant={isFavorite ? "default" : "outline"}
              className="rounded-full active:scale-95"
              data-testid="toggle-favorite-button"
            >
              <Heart className={`w-5 h-5 mr-2 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'Saved' : 'Save to Favorites'}
            </Button>
            <Button
              onClick={addToShoppingList}
              variant="outline"
              className="rounded-full active:scale-95"
              data-testid="add-to-shopping-list-button"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Add to Shopping List
            </Button>
          </div>
        </div>

        {/* Ingredients */}
        <div className="bg-white rounded-2xl p-8 mb-6 border border-stone-200">
          <h2 className="font-heading font-bold text-3xl text-stone-900 mb-6" data-testid="ingredients-section">
            Ingredients
          </h2>
          <ul className="space-y-3">
            {recipe.ingredients.map((ingredient, idx) => (
              <li key={idx} className="flex items-start gap-3 text-stone-700" data-testid={`ingredient-${idx}`}>
                <span className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></span>
                <span className="capitalize">{ingredient}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-2xl p-8 border border-stone-200">
          <h2 className="font-heading font-bold text-3xl text-stone-900 mb-6" data-testid="instructions-section">
            Instructions
          </h2>
          <ol className="space-y-6">
            {recipe.instructions.map((instruction, idx) => (
              <li key={idx} className="flex gap-4" data-testid={`instruction-${idx}`}>
                <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
                  {idx + 1}
                </span>
                <p className="text-stone-700 pt-1">{instruction}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetailPage;