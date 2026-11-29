import React, { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { getSupabase } from './supabase';
import { consumePendingOrderItem, saveDirectBuyItem } from './pendingOrderAction';
import { useCartStore } from '../store/cartStore';

interface AuthContextType {
  user: any | null;
  profile: any | null;
  loading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  signOut: async () => {},
  refreshProfile: async () => null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const supabase = getSupabase();

  const restorePendingIfOutsideAuthRoutes = () => {
    if (typeof window === 'undefined') return;
    const p = window.location.pathname;
    if (p.startsWith('/auth/callback') || p.startsWith('/account/login') || p.startsWith('/account/register')) {
      return;
    }
    const pending = consumePendingOrderItem();
    if (pending && pending.product) {
      if (pending.intent === 'checkout') {
        saveDirectBuyItem({
          ...pending.product,
          quantity: pending.quantity || 1,
          selectedVariation: pending.selectedVariation,
          cartItemId: `${pending.product.id}` + (pending.selectedVariation ? `-${pending.selectedVariation.id}` : '')
        });
      } else {
        useCartStore.getState().addItem(pending.product, pending.quantity || 1, pending.selectedVariation);
        toast.success(`"${pending.product.name}" a été ajouté à votre panier !`);
      }
    }
  };

  const fetchProfile = async (userId: string) => {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
        return null;
      }
      return data;
    } catch (err) {
      console.error('Catch error fetching profile:', err);
      return null;
    }
  };

  const signOut = async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Error during sign out:', err);
      }
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
    }
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Session error:', error);
      }
      if (session) {
        setUser(session.user);
        restorePendingIfOutsideAuthRoutes();
        fetchProfile(session.user.id).then(profileData => {
          setProfile(profileData);
          setIsAdmin(profileData?.role === 'admin');
        });
      }
      setLoading(false);
    }).catch(err => {
      console.error('Catch session error:', err);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event:', event);
      if (session) {
        setUser(session.user);
        setLoading(false);
        restorePendingIfOutsideAuthRoutes();
        // Fetch profile without blocking UI
        fetchProfile(session.user.id).then(profileData => {
          setProfile(profileData);
          setIsAdmin(profileData?.role === 'admin');
        });
      } else {
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user && supabase) {
      const p = await fetchProfile(user.id);
      setProfile(p);
      setIsAdmin(p?.role === 'admin');
      return p;
    }
    return null;
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
