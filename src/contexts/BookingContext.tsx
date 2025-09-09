'use client';

import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { Seat } from '@/types';

interface Booking {
  id: string;
  tripId: string;
  seatIds: string[];
  seatGenders: Record<string, 'male' | 'female'>;
  passengerInfo: {
    name: string;
    surname: string;
    email: string;
    phone: string;
    gender: 'male' | 'female';
  };
  totalPrice: number;
  bookingDate: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface BookingContextType {
  currentBooking: Booking | null;
  bookingHistory: Booking[];
  loading: boolean;
  error: string | null;
  createBooking: (tripId: string, seats: Seat[], passengerInfo: any, totalPrice: number) => void;
  confirmBooking: (bookingId: string) => Promise<boolean>;
  cancelBooking: (bookingId: string) => Promise<boolean>;
  loadBookingHistory: () => Promise<void>;
  clearCurrentBooking: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
};

interface BookingProviderProps {
  children: React.ReactNode;
}

export const BookingProvider: React.FC<BookingProviderProps> = ({ children }) => {
  const [currentBooking, setCurrentBooking] = useState<Booking | null>(null);
  const [bookingHistory, setBookingHistory] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create a new booking
  const createBooking = useCallback((tripId: string, seats: Seat[], passengerInfo: any, totalPrice: number) => {
    const seatGenders: Record<string, 'male' | 'female'> = seats.reduce((acc, seat) => {
      acc[seat.id] = (seat.gender as 'male' | 'female') || passengerInfo.gender;
      return acc;
    }, {} as Record<string, 'male' | 'female'>);

    const booking: Booking = {
      id: `booking_${Date.now()}`,
      tripId,
      seatIds: seats.map(seat => seat.id),
      seatGenders,
      passengerInfo,
      totalPrice,
      bookingDate: new Date().toISOString(),
      status: 'pending'
    };

    setCurrentBooking(booking);
  }, []);

  const confirmBooking = useCallback(async (bookingId: string): Promise<boolean> => {
    if (!currentBooking || currentBooking.id !== bookingId) {
      setError('Geçersiz rezervasyon');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/book-seats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tripId: currentBooking.tripId,
          seatIds: currentBooking.seatIds,
          passengerInfo: currentBooking.passengerInfo,
          seatGenders: currentBooking.seatGenders
        }),
      });

      if (response.ok) {
        await new Promise(resolve => setTimeout(resolve, 2000));

        const confirmedBooking = { ...currentBooking, status: 'confirmed' as const };
        setCurrentBooking(confirmedBooking);

        setBookingHistory(prev => [confirmedBooking, ...prev]);

        const savedBookings = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
        savedBookings.unshift(confirmedBooking);
        localStorage.setItem('bookingHistory', JSON.stringify(savedBookings));

        setCurrentBooking(null);
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Rezervasyon onaylanamadı');
        return false;
      }
    } catch (err) {
      console.error('Error confirming booking:', err);
      setError('Rezervasyon onaylanırken hata oluştu');
      return false;
    } finally {
      setLoading(false);
    }
  }, [currentBooking]);

  const cancelBooking = useCallback(async (bookingId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      setBookingHistory(prev =>
        prev.map(booking =>
          booking.id === bookingId
            ? { ...booking, status: 'cancelled' as const }
            : booking
        )
      );

      const savedBookings = JSON.parse(localStorage.getItem('bookingHistory') || '[]');
      const updatedBookings = savedBookings.map((booking: Booking) =>
        booking.id === bookingId
          ? { ...booking, status: 'cancelled' as const }
          : booking
      );
      localStorage.setItem('bookingHistory', JSON.stringify(updatedBookings));

      return true;
    } catch (err) {
      console.error('Error cancelling booking:', err);
      setError('Rezervasyon iptal edilirken hata oluştu');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBookingHistory = useCallback(async () => {
    try {
      const savedBookings = localStorage.getItem('bookingHistory');
      if (savedBookings) {
        setBookingHistory(JSON.parse(savedBookings));
      }
    } catch (error) {
      console.error('Error loading booking history:', error);
    }
  }, []);


  const clearCurrentBooking = useCallback(() => {
    setCurrentBooking(null);
  }, []);

  const value: BookingContextType = useMemo(() => ({
    currentBooking,
    bookingHistory,
    loading,
    error,
    createBooking,
    confirmBooking,
    cancelBooking,
    loadBookingHistory,
    clearCurrentBooking,
  }), [
    currentBooking,
    bookingHistory,
    loading,
    error,
    createBooking,
    confirmBooking,
    cancelBooking,
    loadBookingHistory,
    clearCurrentBooking,
  ]);

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
};
