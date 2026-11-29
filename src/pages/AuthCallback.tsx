import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { getSupabase } from '../lib/supabase';
import { useCartStore } from '../store/cartStore';
import { consumePendingOrderItem, saveDirectBuyItem, getDirectBuyItem } from '../lib/pendingOrderAction';

export default function AuthCallback() {
  const navigate = useNavigate();
  const supabase = getSupabase();

  useEffect(() => {
    if (!supabase) return;

    const finalizeAndRedirect = (savedRedirect: string | null) => {
      let redirectTarget = savedRedirect || '/account/dashboard';
      const pending = consumePendingOrderItem();
      if (pending && pending.product) {
        if (pending.intent === 'checkout') {
          const directItem = {
            ...pending.product,
            quantity: pending.quantity || 1,
            selectedVariation: pending.selectedVariation,
            cartItemId: `${pending.product.id}` + (pending.selectedVariation ? `-${pending.selectedVariation.id}` : '')
          };
          saveDirectBuyItem(directItem);
          redirectTarget = '/checkout';
        } else {
          useCartStore.getState().addItem(pending.product, pending.quantity || 1, pending.selectedVariation);
          toast.success(`"${pending.product.name}" a été ajouté à votre panier !`);
        }
      } else if (!savedRedirect && getDirectBuyItem()) {
        redirectTarget = '/checkout';
      }
      localStorage.removeItem('zorando_auth_redirect');
      navigate(redirectTarget, { replace: true });
    };

    const handleCallback = async () => {
      const savedRedirect = localStorage.getItem('zorando_auth_redirect');
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Error in auth callback:', error);
        localStorage.removeItem('zorando_auth_redirect');
        navigate(savedRedirect || '/account/login', { replace: true });
      } else if (data.session) {
        finalizeAndRedirect(savedRedirect);
      } else {
        // Fallback if session is still hydrating from URL hash/code
        setTimeout(async () => {
          const { data: retryData } = await supabase.auth.getSession();
          if (retryData?.session) {
            finalizeAndRedirect(savedRedirect);
          } else {
            localStorage.removeItem('zorando_auth_redirect');
            navigate(savedRedirect || '/account/dashboard', { replace: true });
          }
        }, 1200);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
      <h2 className="text-xl font-bold text-gray-900">Finalisation de la connexion...</h2>
      <p className="text-gray-500 mt-2">Veuillez patienter quelques instants.</p>
    </div>
  );
}
