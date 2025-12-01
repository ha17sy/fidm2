import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ArrowRight, Plus, Minus, ShoppingCart } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useCart } from '@/contexts/CartContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function RestaurantDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(null);
  const { cart, addToCart, updateQuantity, clearCart, subtotal, deliveryFee, total, currentRestaurantId } = useCart();
  const [showCheckout, setShowCheckout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState('');

  useEffect(() => {
    fetchRestaurant();
  }, [id]);

  const fetchRestaurant = async () => {
    try {
      const res = await axios.get(`${API}/restaurants/${id}`);
      setRestaurant(res.data);
    } catch (error) {
      toast.error('خطأ في تحميل المطعم');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (item) => {
    // Check if switching restaurants
    if (currentRestaurantId && currentRestaurantId !== id && cart.length > 0) {
      if (window.confirm('لديك طلبات من مطعم آخر. هل تريد إفراغ السلة والبدء من جديد؟')) {
        clearCart();
        addToCart(item, id);
        toast.success('تمت الإضافة للسلة');
      }
    } else {
      addToCart(item, id);
      toast.success('تمت الإضافة للسلة');
    }
  };

  const handleCheckout = async () => {
    if (!address) {
      toast.error('الرجاء إدخال عنوان التوصيل');
      return;
    }
    if (cart.length === 0) {
      toast.error('السلة فارغة');
      return;
    }

    try {
      const res = await axios.post(`${API}/orders?user_id=${user.id}`, {
        restaurant_id: id,
        items: cart,
        delivery_address: { address },
        notes: ''
      });
      toast.success('تم إنشاء الطلب بنجاح!');
      clearCart();
      navigate(`/order/${res.data.id}`);
    } catch (error) {
      toast.error('خطأ في إنشاء الطلب');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }
  
  if (!restaurant) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-xl font-bold mb-2">المطعم غير موجود</p>
          <Button onClick={() => navigate('/dashboard')}>العودة للرئيسية</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="relative h-64">
        <img
          src="https://images.unsplash.com/photo-1717250180255-5509e931bded?crop=entropy&cs=srgb&fm=jpg&q=85"
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <Button
          variant="secondary"
          size="icon"
          className="absolute top-4 right-4"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>

      <div className="container mx-auto px-4 -mt-12 relative z-10">
        <Card className="p-6 mb-6">
          <h1 className="text-3xl font-black mb-2">{restaurant.name}</h1>
          <p className="text-muted-foreground">{restaurant.description}</p>
          <p className="text-sm text-muted-foreground mt-2">📍 {restaurant.address}</p>
          <p className="text-sm text-muted-foreground">🕐 {restaurant.delivery_time}</p>
        </Card>

        {/* Menu */}
        <h2 className="text-2xl font-bold mb-4">القائمة</h2>
        <div className="grid gap-4 mb-24">
          {restaurant.menu && restaurant.menu.length > 0 ? (
            restaurant.menu.map((item) => (
              <Card key={item.id} className="menu-item p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg">{item.name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                    <p className="text-primary font-bold">{formatPrice(item.price)}</p>
                  </div>
                  <Button onClick={() => handleAddToCart(item)} size="icon">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            <p className="text-center text-muted-foreground">لا توجد عناصر في القائمة</p>
          )}
        </div>
      </div>

      {/* Cart FAB */}
      {cart.length > 0 && (
        <div className="fixed bottom-6 left-0 right-0 px-4 z-50">
          <Button
            className="w-full max-w-md mx-auto h-14 text-lg shadow-2xl"
            onClick={() => setShowCheckout(true)}
          >
            <ShoppingCart className="w-5 h-5 ml-2" />
            عرض السلة ({cart.length}) • {formatPrice(total)}
          </Button>
        </div>
      )}

      {/* Checkout Dialog */}
      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إتمام الطلب</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {cart.map((item) => (
              <div key={item.menu_item_id} className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">{formatPrice(item.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" onClick={() => updateQuantity(item.menu_item_id, -1)}>
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <Button size="icon" variant="outline" onClick={() => updateQuantity(item.menu_item_id, 1)}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span>المجموع الفرعي</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>رسوم التوصيل</span>
                <span>{formatPrice(deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg">
                <span>الإجمالي</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
            <div>
              <Label htmlFor="address">عنوان التوصيل</Label>
              <Input
                id="address"
                placeholder="أدخل عنوانك الكامل"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleCheckout}>
              تأكيد الطلب
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
