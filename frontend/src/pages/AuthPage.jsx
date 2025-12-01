import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Utensils, Loader2 } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AuthPage({ onLogin }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [tempPhone, setTempPhone] = useState('');

  const [loginData, setLoginData] = useState({ phone: '', password: '' });
  const [registerData, setRegisterData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    role: 'customer'
  });
  const [otpData, setOtpData] = useState({ phone: '', code: '' });

  const handleGuestMode = () => {
    const guestUser = {
      id: 'guest',
      name: 'ضيف',
      phone: '',
      role: 'customer',
      is_verified: true
    };
    onLogin(guestUser);
    navigate('/dashboard');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/login`, loginData);
      toast.success(res.data.message);
      onLogin(res.data.user);
      
      if (res.data.user.role === 'customer') navigate('/dashboard');
      else if (res.data.user.role === 'delivery') navigate('/delivery');
      else if (res.data.user.role === 'admin') navigate('/admin');
    } catch (error) {
      const errorMsg = typeof error.response?.data?.detail === 'string' 
        ? error.response.data.detail 
        : 'خطأ في تسجيل الدخول';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/register`, registerData);
      toast.success(res.data.message);
      toast.info(`رمز التحقق: ${res.data.mock_otp}`);
      setTempPhone(registerData.phone);
      setOtpData({ ...otpData, phone: registerData.phone });
      setShowOTP(true);
    } catch (error) {
      const errorMsg = typeof error.response?.data?.detail === 'string' 
        ? error.response.data.detail 
        : 'خطأ في التسجيل';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-otp`, otpData);
      toast.success(res.data.message);
      setShowOTP(false);
      // Auto login after verification
      const loginRes = await axios.post(`${API}/auth/login`, {
        phone: tempPhone,
        password: registerData.password
      });
      onLogin(loginRes.data.user);
      if (registerData.role === 'customer') navigate('/dashboard');
      else if (registerData.role === 'delivery') navigate('/delivery');
      else if (registerData.role === 'admin') navigate('/admin');
    } catch (error) {
      const errorMsg = typeof error.response?.data?.detail === 'string' 
        ? error.response.data.detail 
        : 'رمز التحقق غير صحيح';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (showOTP) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Utensils className="w-12 h-12 text-primary mx-auto mb-4" />
            <CardTitle className="text-2xl">تحقق من رقم الهاتف</CardTitle>
            <CardDescription>أدخل رمز التحقق المرسل إلى {tempPhone}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div>
                <Label htmlFor="otp-code">رمز التحقق</Label>
                <Input
                  id="otp-code"
                  placeholder="123456"
                  value={otpData.code}
                  onChange={(e) => setOtpData({ ...otpData, code: e.target.value })}
                  required
                  maxLength={6}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
                تحقق
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setShowOTP(false)}
              >
                رجوع
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Utensils className="w-12 h-12 text-primary mx-auto mb-4" />
          <CardTitle className="text-2xl">مرحباً بك في طلباتي</CardTitle>
          <CardDescription>سجل الدخول أو أنشئ حساب جديد</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">تسجيل دخول</TabsTrigger>
              <TabsTrigger value="register">إنشاء حساب</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="login-phone">رقم الهاتف</Label>
                  <Input
                    id="login-phone"
                    placeholder="+963xxxxxxxxx"
                    value={loginData.phone}
                    onChange={(e) => setLoginData({ ...loginData, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="login-password">كلمة المرور</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
                  تسجيل دخول
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label htmlFor="register-name">الاسم</Label>
                  <Input
                    id="register-name"
                    placeholder="أحمد محمد"
                    value={registerData.name}
                    onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="register-phone">رقم الهاتف</Label>
                  <Input
                    id="register-phone"
                    placeholder="+963xxxxxxxxx"
                    value={registerData.phone}
                    onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="register-email">البريد الإلكتروني (اختياري)</Label>
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="ahmad@example.com"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="register-password">كلمة المرور</Label>
                  <Input
                    id="register-password"
                    type="password"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    required
                    minLength={6}
                  />
                </div>
                <div>
                  <Label htmlFor="register-role">نوع الحساب</Label>
                  <Select
                    value={registerData.role}
                    onValueChange={(value) => setRegisterData({ ...registerData, role: value })}
                  >
                    <SelectTrigger id="register-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="customer">عميل</SelectItem>
                      <SelectItem value="delivery">مندوب توصيل</SelectItem>
                      <SelectItem value="admin">مدير</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
                  إنشاء حساب
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 space-y-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={handleGuestMode}
              data-testid="guest-mode-btn"
            >
              المتابعة كضيف (بدون حساب)
            </Button>
            
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => navigate('/')}
            >
              العودة للرئيسية
            </Button>
          </div>

          {/* Demo Accounts Info */}
          <div className="mt-6 p-4 bg-muted rounded-lg text-sm">
            <p className="font-bold mb-2 text-center">📋 حسابات تجريبية للاختبار:</p>
            <div className="space-y-2">
              <div className="bg-background p-2 rounded">
                <p className="font-medium">👤 حساب عميل:</p>
                <p className="text-xs text-muted-foreground">الهاتف: +963999000111</p>
                <p className="text-xs text-muted-foreground">كلمة المرور: demo123</p>
              </div>
              <div className="bg-background p-2 rounded">
                <p className="font-medium">🚚 حساب مندوب:</p>
                <p className="text-xs text-muted-foreground">الهاتف: +963999000222</p>
                <p className="text-xs text-muted-foreground">كلمة المرور: demo123</p>
              </div>
              <div className="bg-background p-2 rounded">
                <p className="font-medium">👨‍💼 حساب مدير:</p>
                <p className="text-xs text-muted-foreground">الهاتف: +963999000333</p>
                <p className="text-xs text-muted-foreground">كلمة المرور: demo123</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
