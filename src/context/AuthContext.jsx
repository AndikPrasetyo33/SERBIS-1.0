// ====================================================================
// SERBIS - AUTHENTICATION CONTEXT & RBAC
// ====================================================================
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch user profile from public.profiles
  const fetchProfile = useCallback(async (userId) => {
    if (!userId || !isSupabaseConfigured) {
      setProfile(null);
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error.message);
        return null;
      }

      setProfile(data);
      return data;
    } catch (err) {
      console.error('Unexpected error fetching profile:', err);
      return null;
    }
  }, []);

  // Reload current user's profile
  const reloadProfile = useCallback(async () => {
    if (user?.id) {
      return await fetchProfile(user.id);
    }
    return null;
  }, [user?.id, fetchProfile]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    // 1. Initial active session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchProfile(currentUser.id).finally(() => setLoading(false));
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    // 2. Listen for auth changes (sign in, sign out, token refreshed)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchProfile(currentUser.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  // Sign In with email & password
  const login = async (email, password) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase belum dikonfigurasi di file .env');
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    let userProfile = null;
    if (data.user) {
      userProfile = await fetchProfile(data.user.id);
      if (userProfile?.is_blocked && userProfile?.role !== 'admin') {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        const reasonSuffix = userProfile.blocked_reason
          ? ` Alasan: ${userProfile.blocked_reason}`
          : '';
        throw new Error(
          `Akun Anda telah diblokir oleh administrator.${reasonSuffix}`
        );
      }
    }
    return { ...data, profile: userProfile };
  };

  // Sign Up (strictly produces consumer role)
  const register = async (email, password, fullName, phone) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase belum dikonfigurasi di file .env');
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || '',
        },
      },
    });
    if (error) throw error;
    return data;
  };

  // Sign Out
  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
  };

  // Request password reset email
  const resetPassword = async (email) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase belum dikonfigurasi di file .env');
    }
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
    return data;
  };

  // Update profile details (full_name, phone)
  const updateProfile = async ({ fullName, phone }) => {
    if (!user || !isSupabaseConfigured) {
      throw new Error('Pengguna belum login.');
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        phone,
      })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    // Keep auth user metadata in sync
    const { data: authData } = await supabase.auth.updateUser({
      data: { full_name: fullName, phone },
    });
    if (authData?.user) {
      setUser(authData.user);
    }

    setProfile(data);
    return data;
  };

  // Update or remove profile avatar (persists to auth metadata + profiles.avatar_url if available)
  const updateAvatar = async (nextAvatarUrl) => {
    if (!user || !isSupabaseConfigured) {
      throw new Error('Pengguna belum login.');
    }

    const normalizedUrl = nextAvatarUrl || null;

    const { data: authData, error: authError } = await supabase.auth.updateUser({
      data: { avatar_url: normalizedUrl },
    });

    if (authError) throw authError;
    if (authData?.user) {
      setUser(authData.user);
    }

    // Best-effort sync to public.profiles.avatar_url (in case column is present in DB)
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: normalizedUrl })
        .eq('id', user.id)
        .select()
        .maybeSingle();

      if (!profileError && profileData) {
        setProfile(profileData);
        return normalizedUrl;
      }
    } catch {
      // Ignore if avatar_url column does not exist in public.profiles yet
    }

    setProfile((prev) => (prev ? { ...prev, avatar_url: normalizedUrl } : prev));
    return normalizedUrl;
  };

  const removeAvatar = async () => updateAvatar(null);

  const role = profile?.role || 'consumer';
  const isAdmin = role === 'admin';
  const isBlocked = Boolean(profile?.is_blocked && !isAdmin);
  const blockedReason = profile?.blocked_reason || '';
  const isAuthenticated = Boolean(user);
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        avatarUrl,
        role,
        isAdmin,
        isBlocked,
        blockedReason,
        isAuthenticated,
        loading,
        isConfigured: isSupabaseConfigured,
        login,
        register,
        logout,
        resetPassword,
        updateProfile,
        updateAvatar,
        removeAvatar,
        reloadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

