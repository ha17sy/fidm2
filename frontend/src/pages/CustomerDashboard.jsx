import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { Search, Star, Clock, MapPin, LogOut, ShoppingCart } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CustomerDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      const res = await axios.get(`${API}/restaurants`);
      setRestaurants(res.data);
    } catch (error) {
      toast.error('خطأ في تحميل المطاعم');
    } finally {
      setLoading(false);
    }
  };

  const filteredRestaurants = restaurants.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-light sticky top-0 z-50 border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">مرحباً، {user.name}</h1>
            <p className="text-sm text-muted-foreground">اطلب طعامك المفضل</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/order/history')}>
              <ShoppingCart className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onLogout}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Search */}
        <div className="search-bar mb-8">
          <div className="flex items-center gap-3">
            <Search className="w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="ابحث عن مطعم أو وجبة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border-0 focus-visible:ring-0"
            />
          </div>
        </div>

        {/* Featured */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">المطاعم المميزة ⭐</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRestaurants
              .filter(r => r.subscription_plan !== 'free')
              .map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} onClick={() => navigate(`/restaurant/${restaurant.id}`)} />
              ))}
          </div>
        </div>

        {/* All Restaurants */}
        <div>
          <h2 className="text-2xl font-bold mb-4">جميع المطاعم</h2>
          {loading ? (
            <p className="text-center text-muted-foreground">جاري التحميل...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRestaurants.map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} onClick={() => navigate(`/restaurant/${restaurant.id}`)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant, onClick }) {
  const isFeatured = restaurant.subscription_plan !== 'free';
  
  return (
    <Card className="restaurant-card cursor-pointer" onClick={onClick} data-testid={`restaurant-card-${restaurant.id}`}>
      <div className="relative h-48 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1717250180255-5509e931bded?crop=entropy&cs=srgb&fm=jpg&q=85"
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        {isFeatured && (
          <div className="badge-featured absolute top-3 left-3">⭐ مميز</div>
        )}
        {!restaurant.is_open && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-white text-lg font-bold">مغلق</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-xl font-bold mb-2">{restaurant.name}</h3>
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{restaurant.description}</p>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
            <span>{restaurant.rating.toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{restaurant.delivery_time}</span>
          </div>
        </div>
        {restaurant.minimum_order > 0 && (
          <p className="text-xs text-muted-foreground mt-2">
            حد أدنى: {formatPrice(restaurant.minimum_order)}
          </p>
        )}
      </div>
    </Card>
  );
}
