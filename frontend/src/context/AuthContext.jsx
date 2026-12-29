import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { publicApi, registerPublicAuthFail } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [favouriteIds, setFavouriteIds] = useState([]);

  const fetchFavourites = useCallback(async () => {
    try {
      const { data } = await publicApi.get('/favourites');
      setFavouriteIds(data.data?.favouriteIds || []);
    } catch {
      setFavouriteIds([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await publicApi.get('/auth/me');
      const currentUser = data.data?.user || null;
      setUser(currentUser);
      if (currentUser) {
        await fetchFavourites();
      } else {
        setFavouriteIds([]);
      }
      return currentUser;
    } catch {
      setUser(null);
      setFavouriteIds([]);
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchFavourites]);

  useEffect(() => {
    registerPublicAuthFail(() => {
      setUser(null);
      setFavouriteIds([]);
    });
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const { data } = await publicApi.post('/auth/login', credentials);
    setUser(data.data.user);
    await fetchFavourites();
    return data.data.user;
  };

  const registerCustomer = async (payload) => {
    const { data } = await publicApi.post('/auth/register', payload);
    setUser(data.data.user);
    return data;
  };

  const registerOwner = async (formData, onUploadProgress) => {
    const { data } = await publicApi.post('/auth/register-owner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    setUser(data.data.user);
    return data;
  };

  const logout = async () => {
    try {
      await publicApi.post('/auth/logout');
    } finally {
      setUser(null);
      setFavouriteIds([]);
    }
  };

  const toggleFavourite = async (propertyId) => {
    if (!user) return { requiresAuth: true };
    const isFav = favouriteIds.includes(String(propertyId));
    if (isFav) {
      await publicApi.delete(`/favourites/${propertyId}`);
      setFavouriteIds((prev) => prev.filter((id) => id !== String(propertyId)));
      return { saved: false };
    }
    await publicApi.post(`/favourites/${propertyId}`);
    setFavouriteIds((prev) => [...prev, String(propertyId)]);
    return { saved: true };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        favouriteIds,
        isAuthenticated: Boolean(user),
        isVerifiedOwner: user?.role === 'owner' && user?.verificationStatus === 'Approved',
        login,
        registerCustomer,
        registerOwner,
        logout,
        refreshUser,
        toggleFavourite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
