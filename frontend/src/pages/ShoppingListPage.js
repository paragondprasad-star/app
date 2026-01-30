import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ShoppingCart, Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ShoppingListPage = () => {
  const { user, getAuthHeaders, setShowAuth } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setShowAuth(true);
      navigate('/');
      return;
    }
    fetchShoppingList();
  }, [user]);

  const fetchShoppingList = async () => {
    try {
      const response = await axios.get(`${API}/user/shopping-list`, {
        headers: getAuthHeaders()
      });
      setItems(response.data);
    } catch (error) {
      console.error('Failed to fetch shopping list:', error);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;

    try {
      await axios.post(`${API}/user/shopping-list`, { item: newItem }, {
        headers: getAuthHeaders()
      });
      setNewItem('');
      toast.success('Item added');
      fetchShoppingList();
    } catch (error) {
      console.error('Failed to add item:', error);
      toast.error('Failed to add item');
    }
  };

  const toggleItem = async (itemId, currentStatus) => {
    try {
      await axios.patch(`${API}/user/shopping-list/${itemId}`, { checked: !currentStatus }, {
        headers: getAuthHeaders()
      });
      fetchShoppingList();
    } catch (error) {
      console.error('Failed to update item:', error);
      toast.error('Failed to update item');
    }
  };

  const deleteItem = async (itemId) => {
    try {
      await axios.delete(`${API}/user/shopping-list/${itemId}`, {
        headers: getAuthHeaders()
      });
      toast.success('Item deleted');
      fetchShoppingList();
    } catch (error) {
      console.error('Failed to delete item:', error);
      toast.error('Failed to delete item');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <ShoppingCart className="w-8 h-8 text-primary" />
            <h1 className="font-heading font-bold text-5xl md:text-6xl text-stone-900" data-testid="shopping-list-page-title">
              Shopping List
            </h1>
          </div>
          <p className="text-lg text-stone-600">Keep track of ingredients you need</p>
        </div>

        {/* Add Item Form */}
        <form onSubmit={addItem} className="bg-white rounded-2xl p-6 mb-6 border border-stone-200" data-testid="add-item-form">
          <div className="flex gap-3">
            <Input
              placeholder="Add an item..."
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              className="rounded-lg flex-1"
              data-testid="new-item-input"
            />
            <Button type="submit" className="rounded-full active:scale-95" data-testid="add-item-button">
              <Plus className="w-5 h-5 mr-2" />
              Add
            </Button>
          </div>
        </form>

        {/* Shopping List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-stone-500">Loading shopping list...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-stone-200">
            <ShoppingCart className="w-16 h-16 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-500 text-lg mb-2">Your shopping list is empty</p>
            <p className="text-stone-400">Add items manually or from recipe pages</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-6 border border-stone-200">
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors"
                  data-testid={`shopping-item-${item.id}`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={() => toggleItem(item.id, item.checked)}
                      data-testid={`checkbox-${item.id}`}
                    />
                    <span className={`capitalize ${item.checked ? 'line-through text-stone-400' : 'text-stone-700'}`}>
                      {item.item}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteItem(item.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    data-testid={`delete-item-button-${item.id}`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingListPage;