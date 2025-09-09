import { NextResponse } from 'next/server';
import busTripsData from '@/data/busTrips.json';

export async function GET() {
  try {
    return NextResponse.json(busTripsData);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch bus trips' },
      { status: 500 }
    );
  }
}

