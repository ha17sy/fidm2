import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price) {
  return new Intl.NumberFormat('ar-SY', {
    style: 'currency',
    currency: 'SYP',
    minimumFractionDigits: 0
  }).format(price);
}

export function formatTime(date) {
  return new Intl.DateTimeFormat('ar', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
}

export function getStatusLabel(status) {
  const labels = {
    pending: 'قيد الانتظار',
    assigned: 'تم التعيين',
    preparing: 'قيد التحضير',
    ready: 'جاهز',
    picked_up: 'تم الاستلام',
    on_the_way: 'في الطريق',
    delivered: 'تم التوصيل',
    cancelled: 'ملغي'
  };
  return labels[status] || status;
}

export function getStatusColor(status) {
  const colors = {
    pending: 'bg-yellow-500',
    assigned: 'bg-blue-500',
    preparing: 'bg-purple-500',
    ready: 'bg-green-500',
    picked_up: 'bg-cyan-500',
    on_the_way: 'bg-orange-500',
    delivered: 'bg-emerald-600',
    cancelled: 'bg-red-500'
  };
  return colors[status] || 'bg-gray-500';
}