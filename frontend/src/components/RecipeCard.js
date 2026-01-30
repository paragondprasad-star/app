import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const RecipeCard = ({ recipe }) => {
  return (
    <Link to={`/recipes/${recipe.id}`} data-testid={`recipe-card-${recipe.id}`}>
      <div className="bg-white rounded-2xl overflow-hidden border border-stone-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl group">
        <div className="relative h-56 overflow-hidden">
          <img
            src={recipe.image}
            alt={recipe.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute top-3 right-3">
            <Badge className="bg-accent text-accent-foreground rounded-full px-3 py-1" data-testid={`recipe-cuisine-badge-${recipe.id}`}>
              {recipe.cuisine}
            </Badge>
          </div>
        </div>
        <div className="p-6">
          <h3 className="font-heading font-bold text-xl text-stone-900 mb-2" data-testid={`recipe-name-${recipe.id}`}>
            {recipe.name}
          </h3>
          <p className="text-stone-600 text-sm mb-4 line-clamp-2">{recipe.description}</p>
          <div className="flex items-center gap-4 text-stone-500 text-sm">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{recipe.prep_time + recipe.cook_time} min</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{recipe.servings} servings</span>
            </div>
          </div>
          {recipe.dietary && recipe.dietary.length > 0 && (
            <div className="flex gap-2 mt-3 flex-wrap">
              {recipe.dietary.map((diet, idx) => (
                <Badge key={idx} variant="outline" className="text-xs rounded-full">
                  {diet}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};