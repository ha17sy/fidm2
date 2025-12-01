import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { MapPin, Package, Truck, CheckCircle } from 'lucide-react';
import { formatPrice, getStatusLabel, getStatusColor } from '@/lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function OrderTracking({ user }) {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [id]);

  const fetchOrder = async () => {
    try {
      const res = await axios.get(`${API}/orders/${id}`);
      setOrder(res.data);
    } catch (error) {
      toast.error('خطأ في تحميل الطلب');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen">جاري التحميل...</div>;
  if (!order) return <div className="flex items-center justify-center min-h-screen">الطلب غير موجود</div>;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold">طلب #{order.order_number}</h1>
              <p className="text-sm text-muted-foreground">معرف: {order.id.slice(0, 8)}</p>
            </div>
            <Badge className={`${getStatusColor(order.status)} text-white`}>
              {getStatusLabel(order.status)}
            </Badge>
          </div>
          
          {/* Order Timeline */}
          <div className="space-y-4 mt-6">
            <TimelineStep
              icon={<Package className="w-5 h-5" />}
              title="تم استلام الطلب"
              active={order.status !== 'pending'}
            />
            <TimelineStep
              icon={<Truck className="w-5 h-5" />}
              title="قيد التحضير"
              active={['preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'].includes(order.status)}
            />
            <TimelineStep
              icon={<MapPin className="w-5 h-5" />}
              title="في الطريق"
              active={['picked_up', 'on_the_way', 'delivered'].includes(order.status)}
            />
            <TimelineStep
              icon={<CheckCircle className="w-5 h-5" />}
              title="تم التوصيل"
              active={order.status === 'delivered'}
              last
            />
          </div>
        </Card>

        {/* Order Details */}
        <Card className="p-6">
          <h2 className="text-lg font-bold mb-4">تفاصيل الطلب</h2>
          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t pt-3 mt-3 space-y-2">
              <div className="flex justify-between">
                <span>المجموع الفرعي</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>رسوم التوصيل</span>
                <span>{formatPrice(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg">
                <span>الإجمالي</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>
        </Card>

        {order.delivery_code && (
          <Card className="p-6 mt-6 text-center">
            <h3 className="font-bold mb-2">رمز التحقق</h3>
            <p className="text-3xl font-black text-primary tracking-wider">{order.delivery_code}</p>
            <p className="text-sm text-muted-foreground mt-2">أعط هذا الرمز لمندوب التوصيل</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function TimelineStep({ icon, title, active, last }) {
  return (
    <div className="timeline-step">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
        {icon}
      </div>
      <div className="flex-1">
        <p className={`font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`}>{title}</p>
      </div>
    </div>
  );
}
