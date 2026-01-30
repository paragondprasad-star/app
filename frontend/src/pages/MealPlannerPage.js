import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MealPlannerPage = () => {
  const { user, getAuthHeaders, setShowAuth } = useAuth();
  const navigate = useNavigate();
  const [mealPlans, setMealPlans] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMealType, setSelectedMealType] = useState('breakfast');

  useEffect(() => {
    if (!user) {
      setShowAuth(true);
      navigate('/');
      return;
    }
    fetchMealPlans();
    fetchRecipes();
  }, [user]);

  const fetchMealPlans = async () => {
    try {
      const response = await axios.get(`${API}/user/meal-plans`, {
        headers: getAuthHeaders()
      });
      setMealPlans(response.data);
    } catch (error) {
      console.error('Failed to fetch meal plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipes = async () => {
    try {
      const response = await axios.get(`${API}/recipes`);
      setRecipes(response.data);
    } catch (error) {
      console.error('Failed to fetch recipes:', error);
    }
  };

  const addMealPlan = async () => {
    if (!selectedRecipe || !selectedDate) {
      toast.error('Please select a recipe and date');
      return;
    }

    try {
      await axios.post(`${API}/user/meal-plans`, {
        recipe_id: selectedRecipe,
        date: selectedDate,
        meal_type: selectedMealType
      }, {
        headers: getAuthHeaders()
      });
      toast.success('Meal added to planner');
      setShowAddDialog(false);
      setSelectedRecipe('');
      setSelectedDate('');
      fetchMealPlans();
    } catch (error) {
      console.error('Failed to add meal plan:', error);
      toast.error('Failed to add meal');
    }
  };

  const removeMealPlan = async (planId) => {
    try {
      await axios.delete(`${API}/user/meal-plans/${planId}`, {
        headers: getAuthHeaders()
      });
      toast.success('Meal removed from planner');
      fetchMealPlans();
    } catch (error) {
      console.error('Failed to remove meal plan:', error);
      toast.error('Failed to remove meal');
    }
  };

  const getRecipeById = (recipeId) => {
    return recipes.find(r => r.id === recipeId);
  };

  const groupedMealPlans = mealPlans.reduce((acc, plan) => {
    if (!acc[plan.date]) {
      acc[plan.date] = [];
    }
    acc[plan.date].push(plan);
    return acc;
  }, {});

  if (!user) return null;

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <CalendarIcon className="w-8 h-8 text-primary" />
              <h1 className="font-heading font-bold text-5xl md:text-6xl text-stone-900" data-testid="meal-planner-page-title">
                Meal Planner
              </h1>
            </div>
            <p className="text-lg text-stone-600">Plan your meals for the week</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="rounded-full active:scale-95" data-testid="add-meal-button">
            Add Meal
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-stone-500">Loading meal plans...</p>
          </div>
        ) : Object.keys(groupedMealPlans).length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-stone-200">
            <CalendarIcon className="w-16 h-16 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-500 text-lg mb-2">No meals planned yet</p>
            <p className="text-stone-400">Start planning your meals for the week!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.keys(groupedMealPlans).sort().map((date) => (
              <div key={date} className="bg-white rounded-2xl p-6 border border-stone-200" data-testid={`meal-plan-date-${date}`}>
                <h3 className="font-heading font-bold text-2xl text-stone-900 mb-4">
                  {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </h3>
                <div className="space-y-4">
                  {groupedMealPlans[date].map((plan) => {
                    const recipe = getRecipeById(plan.recipe_id);
                    if (!recipe) return null;
                    return (
                      <div key={plan.id} className="flex items-center justify-between p-4 bg-stone-50 rounded-xl" data-testid={`meal-plan-item-${plan.id}`}>
                        <div className="flex items-center gap-4">
                          <img src={recipe.image} alt={recipe.name} className="w-20 h-20 rounded-lg object-cover" />
                          <div>
                            <p className="font-bold text-sm text-primary uppercase mb-1">{plan.meal_type}</p>
                            <h4 className="font-heading font-bold text-lg text-stone-900">{recipe.name}</h4>
                            <p className="text-sm text-stone-600">{recipe.cuisine} - {recipe.category}</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeMealPlan(plan.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          data-testid={`remove-meal-button-${plan.id}`}
                        >
                          <Trash2 className="w-5 h-5" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Meal Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md" data-testid="add-meal-dialog" aria-describedby="meal-description">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Add Meal to Planner</DialogTitle>
            <p id="meal-description" className="sr-only">
              Select a recipe, date, and meal type to add to your meal planner
            </p>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Recipe</Label>
              <Select value={selectedRecipe} onValueChange={setSelectedRecipe}>
                <SelectTrigger data-testid="select-recipe">
                  <SelectValue placeholder="Select a recipe" />
                </SelectTrigger>
                <SelectContent>
                  {recipes.map(recipe => (
                    <SelectItem key={recipe.id} value={recipe.id}>{recipe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg"
                data-testid="select-date"
              />
            </div>
            <div>
              <Label>Meal Type</Label>
              <Select value={selectedMealType} onValueChange={setSelectedMealType}>
                <SelectTrigger data-testid="select-meal-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={addMealPlan} className="w-full rounded-full" data-testid="confirm-add-meal-button">
              Add to Planner
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MealPlannerPage;