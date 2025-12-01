import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { LogOut, MapPin, Package, CheckCircle } from 'lucide-react';
import { formatPrice, getStatusLabel, getStatusColor } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DeliveryDashboard({ user, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deliveryPerson, setDeliveryPerson] = useState(null);
  const [showCodeDialog, setShowCodeDialog] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryCode, setDeliveryCode] = useState('');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      // Get all available orders
      const ordersRes = await axios.get(`${API}/orders`);
      const available = ordersRes.data.filter(o => o.status === 'pending' || o.status === 'preparing');
      setOrders(available);

      // Get my assigned orders
      const deliveryRes = await axios.get(`${API}/delivery-persons`);
      const me = deliveryRes.data.find(d => d.user_id === user.id);
      if (me) {
        setDeliveryPerson(me);
        const myOrdersRes = await axios.get(`${API}/orders?delivery_person_id=${me.id}`);
        setMyOrders(myOrdersRes.data.filter(o => o.status !== 'delivered'));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const acceptOrder = async (orderId) => {
    if (!deliveryPerson) {
      toast.error('الرجاء التسجيل كمندوب توصيل أولاً');
      return;
    }

    try {
      await axios.post(`${API}/orders/${orderId}/assign?delivery_person_id=${deliveryPerson.id}`);
      toast.success('تم قبول الطلب');
      fetchData();
    } catch (error) {
      toast.error('خطأ في قبول الطلب');
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      await axios.patch(`${API}/orders/${orderId}/status?new_status=${newStatus}`);
      toast.success('تم تحديث الحالة');
      fetchData();
    } catch (error) {
      toast.error('خطأ في تحديث الحالة');
    }
  };

  const handleDeliverOrder = (order) => {
    setSelectedOrder(order);
    setShowCodeDialog(true);
    setDeliveryCode('');
  };

  const verifyAndDeliver = async () => {
    if (!deliveryCode || !selectedOrder) return;

    try {
      await axios.post(`${API}/orders/${selectedOrder.id}/verify-code?code=${deliveryCode}`);
      toast.success('تم التوصيل بنجاح!');
      setShowCodeDialog(false);
      setDeliveryCode('');
      setSelectedOrder(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'رمز التحقق غير صحيح');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-light sticky top-0 z-50 border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">لوحة المندوب</h1>
            <p className="text-sm text-muted-foreground">{user.name}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onLogout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* My Active Orders */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">طلباتي النشطة</h2>
          {myOrders.length > 0 ? (
            <div className="grid gap-4">
              {myOrders.map((order) => (
                <Card key={order.id} className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-bold">طلب #{order.order_number}</h3>
                      <p className="text-sm text-muted-foreground">
                        {order.items.length} عنصر • {formatPrice(order.total)}
                      </p>
                    </div>
                    <Badge className={`${getStatusColor(order.status)} text-white`}>
                      {getStatusLabel(order.status)}
                    </Badge>
                  </div>
                  <p className="text-sm mb-3">
                    <MapPin className="w-4 h-4 inline ml-1" />
                    {order.delivery_address?.address}
                  </p>
                  <div className="flex gap-2">
                    {order.status === 'assigned' && (
                      <Button size="sm" onClick={() => updateStatus(order.id, 'picked_up')}>
                        تم الاستلام
                      </Button>
                    )}
                    {order.status === 'picked_up' && (
                      <Button size="sm" onClick={() => updateStatus(order.id, 'on_the_way')}>
                        في الطريق
                      </Button>
                    )}
                    {order.status === 'on_the_way' && (
                      <Button size="sm" onClick={() => handleDeliverOrder(order)}>
                        <CheckCircle className="w-4 h-4 ml-1" />
                        تأكيد التسليم
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">لا توجد طلبات نشطة</p>
          )}
        </div>

        {/* Available Orders */}
        <div>
          <h2 className="text-2xl font-bold mb-4">الطلبات المتاحة</h2>
          {loading ? (
            <p className="text-center text-muted-foreground">جاري التحميل...</p>
          ) : orders.length > 0 ? (
            <div className="grid gap-4">
              {orders.map((order) => (
                <Card key={order.id} className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-bold">طلب #{order.order_number}</h3>
                      <p className="text-sm text-muted-foreground">
                        {order.items.length} عنصر • {formatPrice(order.total)}
                      </p>
                    </div>
                    <Package className="w-6 h-6 text-primary" />
                  </div>
                  <p className="text-sm mb-3">
                    <MapPin className="w-4 h-4 inline ml-1" />
                    {order.delivery_address?.address}
                  </p>
                  <Button size="sm" onClick={() => acceptOrder(order.id)}>
                    قبول الطلب
                  </Button>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">لا توجد طلبات متاحة حالياً</p>
          )}
        </div>
      </div>

      {/* Delivery Code Verification Dialog */}
      <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد التسليم</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              اطلب رمز التحقق من العميل لإتمام التسليم
            </p>
            <div>
              <Label htmlFor="delivery-code">رمز التحقق (6 أرقام)</Label>
              <Input
                id="delivery-code"
                placeholder="123456"
                value={deliveryCode}
                onChange={(e) => setDeliveryCode(e.target.value)}
                maxLength={6}
                className="text-2xl text-center tracking-widest"
              />
            </div>
            <Button className="w-full" onClick={verifyAndDeliver}>
              تأكيد التسليم
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
