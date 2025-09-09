'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, AuthContextType } from '@/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const foundUser = users.find((u: User) => u.email === email && u.password === password);

      if (foundUser) {
        setUser(foundUser);
        localStorage.setItem('user', JSON.stringify(foundUser));
        setLoading(false);
        return true;
      } else {
        setError('E-posta veya şifre hatalı');
        setLoading(false);
        return false;
      }
    } catch (err) {
      setError('Giriş yapılırken bir hata oluştu');
      setLoading(false);
      return false;
    }
  };

  const register = async (userData: Omit<User, 'id'>): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      
      const existingUser = users.find((u: User) => u.email === userData.email);
      if (existingUser) {
        setError('Bu e-posta adresi zaten kullanılıyor');
        setLoading(false);
        return false;
      }

      const newUser: User = {
        ...userData,
        id: Date.now().toString(),
      };
      
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));
      
      setLoading(false);
      return true;
    } catch (err) {
      setError('Kayıt olurken bir hata oluştu');
      setLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    loading,
    error,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

