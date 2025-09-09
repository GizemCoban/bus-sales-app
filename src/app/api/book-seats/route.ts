import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface BookingRequest {
  tripId: string;
  seatIds: string[];
  seatGenders?: Record<string, 'male' | 'female'>;
  passengerInfo: {
    name: string;
    surname: string;
    email: string;
    phone: string;
    gender: 'male' | 'female';
  };
}

const BOOKINGS_FILE = path.join(process.cwd(), 'src', 'data', 'bookings.json');


function getBookedSeats(): Record<string, Record<string, 'male' | 'female'>> {
  try {
    if (fs.existsSync(BOOKINGS_FILE)) {
      const data = fs.readFileSync(BOOKINGS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      const upgraded: Record<string, Record<string, 'male' | 'female'>> = {};
      for (const tripId of Object.keys(parsed || {})) {
        const value = parsed[tripId];
        if (Array.isArray(value)) {
          const map: Record<string, 'male' | 'female'> = {};
          for (const seatId of value) {
            map[seatId] = Math.random() > 0.5 ? 'male' : 'female';
          }
          upgraded[tripId] = map;
        } else {
          upgraded[tripId] = value as Record<string, 'male' | 'female'>;
        }
      }
      return upgraded;
    }
  } catch (error) {
    console.error('Error reading bookings file:', error);
  }
  return {} as Record<string, Record<string, 'male' | 'female'>>;
}

function saveBookedSeats(bookings: Record<string, Record<string, 'male' | 'female'>>) {
  try {
    const dataDir = path.dirname(BOOKINGS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2));
  } catch (error) {
    console.error('Error saving bookings file:', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: BookingRequest = await request.json();
    const { tripId, seatIds, passengerInfo, seatGenders } = body;

    if (!tripId || !seatIds || seatIds.length === 0) {
      return NextResponse.json(
        { error: 'Invalid booking data' },
        { status: 400 }
      );
    }


    const bookings = getBookedSeats();
    const existingBookedMap = bookings[tripId] || {};
    const alreadyBooked = seatIds.filter(seatId => !!existingBookedMap[seatId]);

    if (alreadyBooked.length > 0) {
      return NextResponse.json(
        { error: `Seats ${alreadyBooked.join(', ')} are already booked` },
        { status: 409 }
      );
    }

    const tripBookings = { ...existingBookedMap } as Record<string, 'male' | 'female'>;
    for (const seatId of seatIds) {
      const gender = seatGenders?.[seatId] || passengerInfo.gender || (Math.random() > 0.5 ? 'male' : 'female');
      tripBookings[seatId] = gender;
    }
    bookings[tripId] = tripBookings;
    saveBookedSeats(bookings);

    try {
      const tripsData = await import('@/data/busTrips.json');
      const trips = tripsData.default;
      const tripIndex = trips.findIndex((trip: any) => trip.id === tripId);

      if (tripIndex !== -1) {
        trips[tripIndex].availableSeats -= seatIds.length;
        if (trips[tripIndex].availableSeats < 0) {
          trips[tripIndex].availableSeats = 0;
        }

        const fs = require('fs');
        const path = require('path');
        const tripsFile = path.join(process.cwd(), 'src', 'data', 'busTrips.json');
        fs.writeFileSync(tripsFile, JSON.stringify(trips, null, 2));

        console.log(`Updated trip ${tripId}: availableSeats = ${trips[tripIndex].availableSeats}`);
      }
    } catch (error) {
      console.error('Error updating trip data:', error);
    }


    return NextResponse.json({
      success: true,
      message: 'Seats booked successfully',
      bookingId: `booking_${Date.now()}`,
      bookedSeats: seatIds
    });

  } catch (error) {
    console.error('Error booking seats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tripId = searchParams.get('tripId');

    if (!tripId) {
      return NextResponse.json(
        { error: 'Trip ID is required' },
        { status: 400 }
      );
    }

    const bookings = getBookedSeats();
    const bookedMap = bookings[tripId] || {};
    const bookedSeats = Object.keys(bookedMap);
    const genders = bookedMap;

    return NextResponse.json({
      tripId,
      bookedSeats,
      genders
    });

  } catch (error) {
    console.error('Error fetching booked seats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
