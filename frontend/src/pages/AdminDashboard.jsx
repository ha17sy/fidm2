import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { LogOut, Users, Store, Truck, DollarSign } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState({});
  const [restaurants, setRestaurants] = useState([]);
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [loading, setLoading] = useState(true);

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
            <div className="grid gap-4">
              {restaurants.map((restaurant) => (
                <Card key={restaurant.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{restaurant.name}</h3>
                      <p className="text-sm text-muted-foreground">{restaurant.address}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        خطة: {restaurant.subscription_plan}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => updateSubscription(restaurant.id, 'featured')}>
                        مميز
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateSubscription(restaurant.id, 'premium')}>
                        بريميوم
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="delivery" className="mt-6">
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
