import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/ThemeProvider';
import { Sun, Moon, Utensils, Clock, MapPin, Shield } from 'lucide-react';

export default function LandingPage({ user, onLogout }) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const handleGetStarted = () => {
    if (user) {
      if (user.role === 'customer') navigate('/dashboard');
      else if (user.role === 'delivery') navigate('/delivery');
      else if (user.role === 'admin') navigate('/admin');
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-light sticky top-0 z-50 border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-black text-foreground">طلباتي</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              data-testid="theme-toggle"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </Button>
            
            {user ? (
              <>
                <Button 
                  variant="outline" 
                  onClick={handleGetStarted}
                  data-testid="dashboard-btn"
                >
                  لوحة التحكم
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={onLogout}
                  data-testid="logout-btn"
                >
                  تسجيل خروج
                </Button>
              </>
            ) : (
              <Button 
                onClick={() => navigate('/auth')}
                data-testid="login-btn"
                className="bg-primary hover:bg-primary/90"
              >
                تسجيل الدخول
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-bg py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-5xl sm:text-6xl lg:text-7xl font-black text-foreground mb-6 animate-slide-in">
            اطلب طعامك المفضل
            <br />
            <span className="text-primary">بسرعة وسهولة</span>
          </h2>
          <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            توصيل سريع من أفضل المطاعم والكافيهات في سوريا
          </p>
          <Button
            size="lg"
            onClick={handleGetStarted}
            data-testid="hero-cta-btn"
            className="btn-primary text-lg px-12 py-6 h-auto"
          >
            ابدأ الطلب الآن
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-card">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl sm:text-4xl font-bold text-center mb-16">لماذا تختار طلباتي؟</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard
              icon={<Clock className="w-12 h-12 text-primary" />}
              title="توصيل سريع"
              description="نضمن وصول طلبك في الوقت المحدد"
            />
            <FeatureCard
              icon={<MapPin className="w-12 h-12 text-primary" />}
              title="تتبع مباشر"
              description="تابع طلبك خطوة بخطوة"
            />
            <FeatureCard
              icon={<Shield className="w-12 h-12 text-primary" />}
              title="دفع آمن"
              description="نظام دفع موثوق وآمن"
            />
            <FeatureCard
              icon={<Utensils className="w-12 h-12 text-primary" />}
              title="تنوع كبير"
              description="مئات المطاعم والكافيهات"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary text-white">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-3xl sm:text-4xl font-bold mb-6">جاهز للبدء؟</h3>
          <p className="text-lg mb-8 opacity-90">
            انضم إلى آلاف المستخدمين واستمتع بتجربة طلب طعام مميزة
          </p>
          <Button
            size="lg"
            variant="secondary"
            onClick={handleGetStarted}
            data-testid="footer-cta-btn"
            className="text-lg px-12 py-6 h-auto"
          >
            ابدأ الآن مجاناً
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card py-8 border-t border-border">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>© 2025 طلباتي. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="card-hover p-8 rounded-xl bg-background border-2 border-border text-center">
      <div className="flex justify-center mb-4">{icon}</div>
      <h4 className="text-xl font-bold mb-2">{title}</h4>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}