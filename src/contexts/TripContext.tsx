'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { BusTrip, Seat } from '@/types';

interface TripContextType {
  trips: BusTrip[];
  selectedTrip: BusTrip | null;
  selectedSeats: Seat[];
  loading: boolean;
  error: string | null;
  loadTrips: () => Promise<void>;
  selectTrip: (trip: BusTrip) => void;
  selectSeat: (seat: Seat) => void;
  deselectSeat: (seatId: string) => void;
  clearSelection: () => void;
  getAvailableSeats: (tripId: string) => Promise<Seat[]>;
  bookSeats: (tripId: string, seatIds: string[]) => Promise<boolean>;
}

const TripContext = createContext<TripContextType | undefined>(undefined);

export const useTrip = () => {
  const context = useContext(TripContext);
  if (context === undefined) {
    throw new Error('useTrip must be used within a TripProvider');
  }
  return context;
};

interface TripProviderProps {
  children: React.ReactNode;
}

export const TripProvider: React.FC<TripProviderProps> = ({ children }) => {
  const [trips, setTrips] = useState<BusTrip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<BusTrip | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/bus-trips');
      if (response.ok) {
        const data = await response.json();
        setTrips(data);
      } else {
        const staticData = await import('@/data/busTrips.json');
        setTrips(staticData.default);
      }
    } catch (err) {
      console.error('Error loading trips:', err);
      const staticData = await import('@/data/busTrips.json');
      setTrips(staticData.default);
    } finally {
      setLoading(false);
    }
  }, []);

  const selectTrip = useCallback((trip: BusTrip) => {
    setSelectedTrip(trip);
    setSelectedSeats([]); 
  }, []);

  const selectSeat = useCallback((seat: Seat) => {
    if (selectedSeats.length >= 5) {
      throw new Error('En fazla 5 koltuk seçebilirsiniz!');
    }
    
    if (selectedSeats.find(s => s.id === seat.id)) {
      throw new Error('Bu koltuk zaten seçili!');
    }
    
    if (seat.isOccupied) {
      throw new Error('Bu koltuk dolu!');
    }
    
    setSelectedSeats(prev => [...prev, seat]);
  }, [selectedSeats]);

  const deselectSeat = useCallback((seatId: string) => {
    setSelectedSeats(prev => prev.filter(s => s.id !== seatId));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedSeats([]);
    setSelectedTrip(null);
  }, []);

  const getAvailableSeats = useCallback(async (tripId: string): Promise<Seat[]> => {
    try {
      const trip = trips.find(t => t.id === tripId);
      if (!trip) return [];

      const totalSeats = trip.totalSeats;
      const seats: Seat[] = [];
    
      let bookedSeats: string[] = [];
      let bookedGenders: Record<string, 'male' | 'female'> = {};
      try {
        const response = await fetch(`/api/book-seats?tripId=${tripId}`);
        if (response.ok) {
          const data = await response.json();
          bookedSeats = data.bookedSeats || [];
          bookedGenders = data.genders || {};
        }
      } catch (error) {
        console.error('Error fetching booked seats:', error);
      }
      
      const seatsPerRow = 4;
      const totalRows = Math.ceil(totalSeats / seatsPerRow);
      
      for (let row = 1; row <= totalRows; row++) {
        for (let col = 1; col <= seatsPerRow; col++) {
          const seatNumber = (row - 1) * seatsPerRow + col;
          if (seatNumber <= totalSeats) {
            const seatId = `${tripId}-${seatNumber}`;
            const isOccupied = bookedSeats.includes(seatId);
            const gender = isOccupied ? bookedGenders[seatId] : undefined;
            
            seats.push({
              id: seatId,
              number: seatNumber.toString(),
              isOccupied,
              gender,
              row,
              column: col
            });
          }
        }
      }
      
      return seats;
    } catch (error) {
      console.error('Error getting available seats:', error);
      return [];
    }
  }, [trips]);

  const bookSeats = useCallback(async (tripId: string, seatIds: string[]): Promise<boolean> => {
    try {
      const response = await fetch('/api/book-seats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tripId,
          seatIds,
        }),
      });

      if (response.ok) {
        await loadTrips();
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Rezervasyon yapılamadı');
        return false;
      }
    } catch (error) {
      console.error('Error booking seats:', error);
      setError('Rezervasyon yapılırken hata oluştu');
      return false;
    }
  }, [loadTrips]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const value: TripContextType = useMemo(() => ({
    trips,
    selectedTrip,
    selectedSeats,
    loading,
    error,
    loadTrips,
    selectTrip,
    selectSeat,
    deselectSeat,
    clearSelection,
    getAvailableSeats,
    bookSeats,
  }), [
    trips,
    selectedTrip,
    selectedSeats,
    loading,
    error,
    loadTrips,
    selectTrip,
    selectSeat,
    deselectSeat,
    clearSelection,
    getAvailableSeats,
    bookSeats,
  ]);

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
};
