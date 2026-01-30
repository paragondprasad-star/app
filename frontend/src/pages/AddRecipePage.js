import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, X } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AddRecipePage = () => {
  const { user, getAuthHeaders, setShowAuth } = useAuth();
  const navigate = useNavigate();
  const [cuisines, setCuisines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    cuisine: '',
    category: '',
    dietary: [],
    ingredients: [''],
    instructions: [''],
    prep_time: '',
    cook_time: '',
    servings: '',
    image: ''
  });

  useEffect(() => {
    if (!user) {
      setShowAuth(true);
      navigate('/');
      return;
    }
    fetchCuisines();
    fetchCategories();
  }, [user]);

  const fetchCuisines = async () => {
    try {
      const response = await axios.get(`${API}/cuisines`);
      setCuisines(response.data.cuisines);
    } catch (error) {
      console.error('Failed to fetch cuisines:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleArrayChange = (field, index, value) => {
    const newArray = [...formData[field]];
    newArray[index] = value;
    setFormData({ ...formData, [field]: newArray });
  };

  const addArrayItem = (field) => {
    setFormData({ ...formData, [field]: [...formData[field], ''] });
  };

  const removeArrayItem = (field, index) => {
    const newArray = formData[field].filter((_, i) => i !== index);
    setFormData({ ...formData, [field]: newArray });
  };

  const toggleDietary = (diet) => {
    const newDietary = formData.dietary.includes(diet)
      ? formData.dietary.filter(d => d !== diet)
      : [...formData.dietary, diet];
    setFormData({ ...formData, dietary: newDietary });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const filteredIngredients = formData.ingredients.filter(i => i.trim());
    const filteredInstructions = formData.instructions.filter(i => i.trim());

    if (filteredIngredients.length === 0 || filteredInstructions.length === 0) {
      toast.error('Please add at least one ingredient and instruction');
      setLoading(false);
      return;
    }

    try {
      const recipeData = {
        ...formData,
        ingredients: filteredIngredients,
        instructions: filteredInstructions,
        prep_time: parseInt(formData.prep_time),
        cook_time: parseInt(formData.cook_time),
        servings: parseInt(formData.servings),
        image: formData.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c'
      };

      const response = await axios.post(`${API}/recipes`, recipeData, {
        headers: getAuthHeaders()
      });
      
      toast.success('Recipe added successfully!');
      navigate(`/recipes/${response.data.id}`);
    } catch (error) {
      console.error('Failed to add recipe:', error);
      toast.error(error.response?.data?.detail || 'Failed to add recipe');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <PlusCircle className="w-8 h-8 text-primary" />
            <h1 className="font-heading font-bold text-5xl md:text-6xl text-stone-900" data-testid="add-recipe-page-title">
              Add New Recipe
            </h1>
          </div>
          <p className="text-lg text-stone-600">Share your favorite recipe with the community</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 border border-stone-200 space-y-6" data-testid="add-recipe-form">
          <div>
            <Label htmlFor="name">Recipe Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              required
              className="rounded-lg"
              data-testid="recipe-name-input"
            />
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              required
              className="rounded-lg"
              rows={3}
              data-testid="recipe-description-input"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Cuisine *</Label>
              <Select value={formData.cuisine} onValueChange={(value) => handleChange('cuisine', value)} required>
                <SelectTrigger className="rounded-lg" data-testid="recipe-cuisine-select">
                  <SelectValue placeholder="Select cuisine" />
                </SelectTrigger>
                <SelectContent>
                  {cuisines.map(cuisine => (
                    <SelectItem key={cuisine} value={cuisine}>{cuisine}</SelectItem>
                  ))}
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Category *</Label>
              <Select value={formData.category} onValueChange={(value) => handleChange('category', value)} required>
                <SelectTrigger className="rounded-lg" data-testid="recipe-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Dietary Options</Label>
            <div className="flex gap-3 mt-2">
              {['vegetarian', 'vegan', 'gluten-free'].map(diet => (
                <Button
                  key={diet}
                  type="button"
                  variant={formData.dietary.includes(diet) ? 'default' : 'outline'}
                  onClick={() => toggleDietary(diet)}
                  className="rounded-full capitalize"
                  data-testid={`dietary-${diet}-button`}
                >
                  {diet}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="prep_time">Prep Time (min) *</Label>
              <Input
                id="prep_time"
                type="number"
                value={formData.prep_time}
                onChange={(e) => handleChange('prep_time', e.target.value)}
                required
                className="rounded-lg"
                data-testid="recipe-prep-time-input"
              />
            </div>
            <div>
              <Label htmlFor="cook_time">Cook Time (min) *</Label>
              <Input
                id="cook_time"
                type="number"
                value={formData.cook_time}
                onChange={(e) => handleChange('cook_time', e.target.value)}
                required
                className="rounded-lg"
                data-testid="recipe-cook-time-input"
              />
            </div>
            <div>
              <Label htmlFor="servings">Servings *</Label>
              <Input
                id="servings"
                type="number"
                value={formData.servings}
                onChange={(e) => handleChange('servings', e.target.value)}
                required
                className="rounded-lg"
                data-testid="recipe-servings-input"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="image">Image URL (optional)</Label>
            <Input
              id="image"
              value={formData.image}
              onChange={(e) => handleChange('image', e.target.value)}
              placeholder="https://example.com/image.jpg"
              className="rounded-lg"
              data-testid="recipe-image-input"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Ingredients *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => addArrayItem('ingredients')} className="rounded-full" data-testid="add-ingredient-button">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {formData.ingredients.map((ingredient, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={ingredient}
                    onChange={(e) => handleArrayChange('ingredients', index, e.target.value)}
                    placeholder="e.g., 2 cups flour"
                    className="rounded-lg"
                    data-testid={`ingredient-input-${index}`}
                  />
                  {formData.ingredients.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeArrayItem('ingredients', index)}
                      className="text-red-600"
                      data-testid={`remove-ingredient-${index}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Instructions *</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => addArrayItem('instructions')} className="rounded-full" data-testid="add-instruction-button">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {formData.instructions.map((instruction, index) => (
                <div key={index} className="flex gap-2">
                  <Textarea
                    value={instruction}
                    onChange={(e) => handleArrayChange('instructions', index, e.target.value)}
                    placeholder={`Step ${index + 1}`}
                    className="rounded-lg"
                    rows={2}
                    data-testid={`instruction-input-${index}`}
                  />
                  {formData.instructions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeArrayItem('instructions', index)}
                      className="text-red-600"
                      data-testid={`remove-instruction-${index}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full rounded-full py-6 text-lg font-bold active:scale-95" data-testid="submit-recipe-button">
            {loading ? 'Adding Recipe...' : 'Add Recipe'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AddRecipePage;