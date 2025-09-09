export interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  gender: 'male' | 'female' | 'other';
  birthDate: string;
}

export interface Seat {
  id: string;
  number: string;
  isOccupied: boolean;
  gender?: 'male' | 'female';
  row: number;
  column: number;
}

export interface BusTrip {
  id: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  busCompany: string;
  availableSeats: number;
  totalSeats: number;
  date?: string;
  seats?: Seat[];
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: Omit<User, 'id'>) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export interface Booking {
  id: string;
  tripId: string;
  seatIds: string[];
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

