import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [currentRestaurantId, setCurrentRestaurantId] = useState(null);

  // Load cart from localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        setCart(parsed.items || []);
        setCurrentRestaurantId(parsed.restaurantId || null);
      } catch (e) {
        console.error('Error loading cart:', e);
      }
    }
  }, []);

  // Save cart to localStorage
  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem('cart', JSON.stringify({
        items: cart,
        restaurantId: currentRestaurantId
      }));
    } else {
      localStorage.removeItem('cart');
    }
  }, [cart, currentRestaurantId]);

  const addToCart = (item, restaurantId) => {
    // If changing restaurant, clear cart
    if (currentRestaurantId && currentRestaurantId !== restaurantId) {
      setCart([{
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        quantity: 1
      }]);
      setCurrentRestaurantId(restaurantId);
      return;
    }

    setCurrentRestaurantId(restaurantId);
    const existing = cart.find(i => i.menu_item_id === item.id);
    
    if (existing) {
      setCart(cart.map(i => 
        i.menu_item_id === item.id 
          ? { ...i, quantity: i.quantity + 1 } 
          : i
      ));
    } else {
      setCart([...cart, {
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        quantity: 1
      }]);
    }
  };

  const updateQuantity = (itemId, delta) => {
    setCart(cart.map(i => {
      if (i.menu_item_id === itemId) {
        const newQty = Math.max(0, i.quantity + delta);
        return { ...i, quantity: newQty };
      }
      return i;
    }).filter(i => i.quantity > 0));
  };

  const clearCart = () => {
    setCart([]);
    setCurrentRestaurantId(null);
    localStorage.removeItem('cart');
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const deliveryFee = 5000;
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider value={{
      cart,
      currentRestaurantId,
      addToCart,
      updateQuantity,
      clearCart,
      subtotal,
      deliveryFee,
      total
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};
