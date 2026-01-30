import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { ChefHat, Heart, Calendar, ShoppingCart, PlusCircle, LogOut, User } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const Navbar = () => {
  const { user, logout, setShowAuth } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-200" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2 group" data-testid="logo-link">
            <ChefHat className="w-8 h-8 text-primary transition-transform duration-300 group-hover:rotate-12" />
            <span className="font-heading font-bold text-2xl text-stone-900">Global Palate</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link to="/recipes" className="text-stone-700 hover:text-primary transition-colors font-medium" data-testid="recipes-nav-link">
              Recipes
            </Link>
            {user && (
              <>
                <Link to="/favorites" className="text-stone-700 hover:text-primary transition-colors font-medium flex items-center gap-1" data-testid="favorites-nav-link">
                  <Heart className="w-4 h-4" />
                  Favorites
                </Link>
                <Link to="/meal-planner" className="text-stone-700 hover:text-primary transition-colors font-medium flex items-center gap-1" data-testid="meal-planner-nav-link">
                  <Calendar className="w-4 h-4" />
                  Meal Planner
                </Link>
                <Link to="/shopping-list" className="text-stone-700 hover:text-primary transition-colors font-medium flex items-center gap-1" data-testid="shopping-list-nav-link">
                  <ShoppingCart className="w-4 h-4" />
                  Shopping List
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link to="/add-recipe">
                  <Button className="rounded-full active:scale-95" data-testid="add-recipe-button">
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Add Recipe
                  </Button>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="rounded-full" data-testid="user-menu-button">
                      <User className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem disabled className="font-medium">
                      {user.name}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout} className="text-red-600" data-testid="logout-button">
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button onClick={() => setShowAuth(true)} className="rounded-full active:scale-95" data-testid="login-button">
                Sign In
              </Button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};