import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Navbar } from '@/components/Navbar';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { RecipeCard } from '@/components/RecipeCard';
import { ChefHat, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const { showAuth, setShowAuth } = useAuth();
  const [featuredRecipes, setFeaturedRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedRecipes();
  }, []);

  const fetchFeaturedRecipes = async () => {
    try {
      const response = await axios.get(`${API}/recipes`);
      setFeaturedRecipes(response.data.slice(0, 6));
    } catch (error) {
      console.error('Failed to fetch recipes:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-orange-50 to-stone-100 py-16 md:py-24" data-testid="hero-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Content */}
            <div className="md:col-span-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="text-sm font-bold tracking-wider uppercase text-primary">Discover World Flavors</span>
              </div>
              <h1 className="font-heading font-bold text-5xl md:text-6xl lg:text-7xl tracking-tight leading-tight text-stone-900 mb-6" data-testid="hero-title">
                Cook with Passion, Share with Love
              </h1>
              <p className="text-base md:text-lg leading-relaxed text-stone-700 mb-8">
                Explore authentic recipes from India, Italy, and around the world. Your culinary journey starts here.
              </p>
              <div className="flex gap-4">
                <Link to="/recipes">
                  <Button className="rounded-full px-8 py-6 text-lg font-bold active:scale-95" data-testid="explore-recipes-button">
                    <Search className="w-5 h-5 mr-2" />
                    Explore Recipes
                  </Button>
                </Link>
                <Button variant="outline" className="rounded-full px-8 py-6 text-lg font-bold border-2 border-primary text-primary hover:bg-primary/5 active:scale-95" onClick={() => setShowAuth(true)} data-testid="get-started-button">
                  <ChefHat className="w-5 h-5 mr-2" />
                  Get Started
                </Button>
              </div>
            </div>

            {/* Right Images - Tetris Grid */}
            <div className="md:col-span-7 grid grid-cols-2 gap-4 auto-rows-[200px]">
              <div className="col-span-2 row-span-2 rounded-2xl overflow-hidden shadow-xl">
                <img
                  src="https://images.unsplash.com/photo-1734775615856-628b2194a978"
                  alt="Rustic Italian Rigatoni Pasta"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1595959524165-0d395008e55b"
                  alt="Vibrant Indian Curry"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1758522484068-4ba2b78add9e"
                  alt="Cooking enthusiast"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Recipes */}
      <section className="py-16 md:py-24" data-testid="featured-recipes-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-heading font-bold text-4xl md:text-5xl tracking-tight text-stone-900 mb-4">
              Featured Recipes
            </h2>
            <p className="text-base md:text-lg text-stone-600 max-w-2xl mx-auto">
              Handpicked delicious recipes from Indian and Italian cuisines
            </p>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-stone-500">Loading recipes...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredRecipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          )}

          <div className="text-center mt-12">
            <Link to="/recipes">
              <Button variant="outline" className="rounded-full px-8 py-6 text-lg font-bold border-2 border-primary text-primary hover:bg-primary/5 active:scale-95" data-testid="view-all-recipes-button">
                View All Recipes
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-primary to-orange-700 py-16 md:py-24 text-white" data-testid="cta-section">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-heading font-bold text-4xl md:text-5xl mb-6">
            Ready to Start Cooking?
          </h2>
          <p className="text-lg md:text-xl mb-8 text-orange-50">
            Join our community and get access to exclusive features like meal planning and shopping lists.
          </p>
          <Button onClick={() => setShowAuth(true)} variant="secondary" className="rounded-full px-8 py-6 text-lg font-bold active:scale-95 bg-white text-primary hover:bg-stone-100" data-testid="cta-join-button">
            Join Now - It's Free!
          </Button>
        </div>
      </section>

      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
};

export default HomePage;