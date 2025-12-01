import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { LogOut, Users, Store, Truck, DollarSign, Plus, Edit, Trash2 } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState({});
  const [restaurants, setRestaurants] = useState([]);
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Restaurant Management
  const [showRestaurantDialog, setShowRestaurantDialog] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState(null);
  const [restaurantForm, setRestaurantForm] = useState({
    name: '',
    description: '',
    address: '',
    phone: '',
    cuisine_types: '',
    delivery_time: '30-45 دقيقة',
    minimum_order: 0
  });

  // Menu Management
  const [showMenuDialog, setShowMenuDialog] = useState(false);
  const [selectedRestaurantForMenu, setSelectedRestaurantForMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({
    name: '',
    description: '',
    price: 0,
    original_price: 0,
    category: '',
    available: true
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, restsRes, deliveryRes] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/restaurants`),
        axios.get(`${API}/delivery-persons`)
      ]);
      setStats(statsRes.data);
      setRestaurants(restsRes.data);
      setDeliveryPersons(deliveryRes.data);
    } catch (error) {
      toast.error('خطأ في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  // Restaurant CRUD
  const handleCreateRestaurant = async () => {
    try {
      const cuisineTypes = restaurantForm.cuisine_types.split(',').map(t => t.trim());
      await axios.post(`${API}/restaurants?owner_id=${user.id}`, {
        ...restaurantForm,
        cuisine_types: cuisineTypes,
        minimum_order: parseFloat(restaurantForm.minimum_order)
      });
      toast.success('تم إضافة المطعم بنجاح');
      setShowRestaurantDialog(false);
      resetRestaurantForm();
      fetchData();
    } catch (error) {
      toast.error('خطأ في إضافة المطعم');
    }
  };

  const handleEditRestaurant = (restaurant) => {
    setEditingRestaurant(restaurant);
    setRestaurantForm({
      name: restaurant.name,
      description: restaurant.description,
      address: restaurant.address,
      phone: restaurant.phone,
      cuisine_types: restaurant.cuisine_types?.join(', ') || '',
      delivery_time: restaurant.delivery_time,
      minimum_order: restaurant.minimum_order
    });
    setShowRestaurantDialog(true);
  };

  const handleUpdateRestaurant = async () => {
    if (!editingRestaurant) return;
    
    try {
      const cuisineTypes = restaurantForm.cuisine_types.split(',').map(t => t.trim());
      await axios.put(`${API}/restaurants/${editingRestaurant.id}`, {
        ...restaurantForm,
        cuisine_types: cuisineTypes,
        minimum_order: parseFloat(restaurantForm.minimum_order)
      });
      toast.success('تم تحديث المطعم بنجاح');
      setShowRestaurantDialog(false);
      setEditingRestaurant(null);
      resetRestaurantForm();
      fetchData();
    } catch (error) {
      toast.error('خطأ في تحديث المطعم');
    }
  };

  const resetRestaurantForm = () => {
    setRestaurantForm({
      name: '',
      description: '',
      address: '',
      phone: '',
      cuisine_types: '',
      delivery_time: '30-45 دقيقة',
      minimum_order: 0
    });
    setEditingRestaurant(null);
  };

  // Menu Item Management
  const handleAddMenuItem = async () => {
    if (!selectedRestaurantForMenu) return;
    
    try {
      await axios.post(`${API}/restaurants/${selectedRestaurantForMenu}/menu`, {
        ...menuForm,
        price: parseFloat(menuForm.price),
        original_price: parseFloat(menuForm.original_price)
      });
      toast.success('تم إضافة العنصر للقائمة');
      setShowMenuDialog(false);
      resetMenuForm();
      fetchData();
    } catch (error) {
      toast.error('خطأ في إضافة العنصر');
    }
  };

  const resetMenuForm = () => {
    setMenuForm({
      name: '',
      description: '',
      price: 0,
      original_price: 0,
      category: '',
      available: true
    });
    setSelectedRestaurantForMenu(null);
  };

  const approveDelivery = async (personId, approved) => {
    try {
      await axios.patch(`${API}/delivery-persons/${personId}/approve?approved=${approved}`);
      toast.success(approved ? 'تم الموافقة' : 'تم الرفض');
      fetchData();
    } catch (error) {
      toast.error('خطأ في تحديث الحالة');
    }
  };

  const updateSubscription = async (restaurantId, plan) => {
    try {
      await axios.patch(`${API}/admin/restaurants/${restaurantId}/subscription?plan=${plan}&duration_days=30`);
      toast.success('تم تحديث الاشتراك');
      fetchData();
    } catch (error) {
      toast.error('خطأ في تحديث الاشتراك');
    }
  };

  const handleDeleteRestaurant = async (restaurantId, restaurantName) => {
    if (!window.confirm(`هل أنت متأكد من حذف مطعم "${restaurantName}"؟`)) {
      return;
    }
    
    try {
      await axios.delete(`${API}/restaurants/${restaurantId}`);
      toast.success('تم حذف المطعم بنجاح');
      fetchData();
    } catch (error) {
      toast.error('خطأ في حذف المطعم');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-light sticky top-0 z-50 border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">لوحة الإدارة</h1>
            <p className="text-sm text-muted-foreground">{user.name}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onLogout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard icon={<Store />} label="المطاعم" value={stats.total_restaurants || 0} />
          <StatCard icon={<Users />} label="المستخدمين" value={stats.total_users || 0} />
          <StatCard icon={<Truck />} label="المندوبين" value={stats.total_delivery_persons || 0} />
          <StatCard icon={<DollarSign />} label="الإيرادات" value={formatPrice(stats.total_revenue || 0)} />
        </div>

        {/* Tabs */}
        <Tabs defaultValue="restaurants" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="restaurants">المطاعم</TabsTrigger>
            <TabsTrigger value="delivery">المندوبين</TabsTrigger>
          </TabsList>

          <TabsContent value="restaurants" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">إدارة المطاعم</h2>
              <Button onClick={() => setShowRestaurantDialog(true)}>
                <Plus className="w-4 h-4 ml-2" />
                إضافة مطعم
              </Button>
            </div>
            <div className="grid gap-4">
              {restaurants.map((restaurant) => (
                <Card key={restaurant.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg">{restaurant.name}</h3>
                      <p className="text-sm text-muted-foreground">{restaurant.description}</p>
                      <p className="text-sm text-muted-foreground mt-1">📍 {restaurant.address}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        خطة: <span className="font-medium">{restaurant.subscription_plan}</span> | 
                        القائمة: {restaurant.menu?.length || 0} عنصر
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setSelectedRestaurantForMenu(restaurant.id);
                          setShowMenuDialog(true);
                        }}
                      >
                        <Plus className="w-3 h-3 ml-1" />
                        إضافة للقائمة
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEditRestaurant(restaurant)}>
                        <Edit className="w-3 h-3 ml-1" />
                        تعديل
                      </Button>
                      <Select value={restaurant.subscription_plan} onValueChange={(value) => updateSubscription(restaurant.id, value)}>
                        <SelectTrigger className="h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="free">مجاني</SelectItem>
                          <SelectItem value="featured">مميز</SelectItem>
                          <SelectItem value="premium">بريميوم</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => handleDeleteRestaurant(restaurant.id, restaurant.name)}
                      >
                        <Trash2 className="w-3 h-3 ml-1" />
                        حذف
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="delivery" className="mt-6">
            <h2 className="text-2xl font-bold mb-4">إدارة المندوبين</h2>
            <div className="grid gap-4">
              {deliveryPersons.map((person) => (
                <Card key={person.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{person.name}</h3>
                      <p className="text-sm text-muted-foreground">{person.phone}</p>
                      <p className="text-xs text-muted-foreground">مركبة: {person.vehicle_type}</p>
                    </div>
                    <div>
                      {person.is_approved ? (
                        <span className="text-green-600 font-medium">✓ موافق عليه</span>
                      ) : (
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => approveDelivery(person.id, true)}>
                            قبول
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => approveDelivery(person.id, false)}>
                            رفض
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add/Edit Restaurant Dialog */}
      <Dialog open={showRestaurantDialog} onOpenChange={(open) => {
        setShowRestaurantDialog(open);
        if (!open) resetRestaurantForm();
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRestaurant ? 'تعديل مطعم' : 'إضافة مطعم جديد'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">اسم المطعم</Label>
              <Input
                id="name"
                value={restaurantForm.name}
                onChange={(e) => setRestaurantForm({...restaurantForm, name: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="description">الوصف</Label>
              <Textarea
                id="description"
                value={restaurantForm.description}
                onChange={(e) => setRestaurantForm({...restaurantForm, description: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="address">العنوان</Label>
              <Input
                id="address"
                value={restaurantForm.address}
                onChange={(e) => setRestaurantForm({...restaurantForm, address: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="phone">رقم الهاتف</Label>
              <Input
                id="phone"
                value={restaurantForm.phone}
                onChange={(e) => setRestaurantForm({...restaurantForm, phone: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="cuisine">أنواع الطعام (مفصولة بفاصلة)</Label>
              <Input
                id="cuisine"
                placeholder="شامي, عربي, حلويات"
                value={restaurantForm.cuisine_types}
                onChange={(e) => setRestaurantForm({...restaurantForm, cuisine_types: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="delivery_time">وقت التوصيل</Label>
                <Input
                  id="delivery_time"
                  value={restaurantForm.delivery_time}
                  onChange={(e) => setRestaurantForm({...restaurantForm, delivery_time: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="minimum">الحد الأدنى للطلب</Label>
                <Input
                  id="minimum"
                  type="number"
                  value={restaurantForm.minimum_order}
                  onChange={(e) => setRestaurantForm({...restaurantForm, minimum_order: e.target.value})}
                />
              </div>
            </div>
            <Button 
              className="w-full" 
              onClick={editingRestaurant ? handleUpdateRestaurant : handleCreateRestaurant}
            >
              {editingRestaurant ? 'تحديث المطعم' : 'إضافة المطعم'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Menu Item Dialog */}
      <Dialog open={showMenuDialog} onOpenChange={(open) => {
        setShowMenuDialog(open);
        if (!open) resetMenuForm();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة عنصر للقائمة</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="item_name">اسم الوجبة</Label>
              <Input
                id="item_name"
                value={menuForm.name}
                onChange={(e) => setMenuForm({...menuForm, name: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="item_desc">الوصف</Label>
              <Textarea
                id="item_desc"
                value={menuForm.description}
                onChange={(e) => setMenuForm({...menuForm, description: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="category">التصنيف</Label>
              <Input
                id="category"
                placeholder="سندويشات, أطباق رئيسية, حلويات..."
                value={menuForm.category}
                onChange={(e) => setMenuForm({...menuForm, category: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="original_price">السعر الأصلي</Label>
                <Input
                  id="original_price"
                  type="number"
                  value={menuForm.original_price}
                  onChange={(e) => setMenuForm({...menuForm, original_price: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="price">سعر التطبيق</Label>
                <Input
                  id="price"
                  type="number"
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({...menuForm, price: e.target.value})}
                />
              </div>
            </div>
            <Button className="w-full" onClick={handleAddMenuItem}>
              إضافة للقائمة
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          {icon}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </div>
    </Card>
  );
}
