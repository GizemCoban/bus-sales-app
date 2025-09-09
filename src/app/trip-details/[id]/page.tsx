'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Card,
  Typography,
  Button,
  Row,
  Col,
  Space,
  Divider,
  Tag,
  Spin,
  Alert,
  message,
  Modal,
  Badge
} from 'antd';
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  TeamOutlined,
  ManOutlined,
  WomanOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { useBooking } from '@/contexts/BookingContext';
import { BusTrip, Seat } from '@/types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function TripDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isAuthenticated, loading } = useAuth();
  const { trips, selectedSeats, selectSeat, deselectSeat, clearSelection, getAvailableSeats, bookSeats, loading: tripsLoading } = useTrip();
  const { createBooking, confirmBooking, currentBooking } = useBooking();
  const [trip, setTrip] = useState<BusTrip | null>(null);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [genderModalVisible, setGenderModalVisible] = useState(false);
  const [pendingSeat, setPendingSeat] = useState<Seat | null>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    clearSelection();
    const loadTrip = async () => {
      if (!params.id) return;

      try {
        setLoadingTrip(true);
        const response = await fetch(`/api/bus-trips/${params.id}`);
        if (response.ok) {
          const tripData = await response.json();
          setTrip(tripData);
          await generateSeats(tripData);
        } else {
          const staticData = await import('@/data/busTrips.json');
          const tripData = staticData.default.find((t: BusTrip) => t.id === params.id);
          if (tripData) {
            setTrip(tripData);
            await generateSeats(tripData);
          }
        }
      } catch (error) {
        console.error('Error loading trip:', error);
        const staticData = await import('@/data/busTrips.json');
        const tripData = staticData.default.find((t: BusTrip) => t.id === params.id);
        if (tripData) {
          setTrip(tripData);
          await generateSeats(tripData);
        }
      } finally {
        setLoadingTrip(false);
      }
    };

    if (isAuthenticated && params.id) {
      loadTrip();
    }
  }, [isAuthenticated, params.id]);

  const generateSeats = async (tripData: BusTrip) => {
    const totalSeats = tripData.totalSeats;
    const seats: Seat[] = [];

    let bookedSeats: string[] = [];
    let bookedGenders: Record<string, 'male' | 'female'> = {};
    try {
      const response = await fetch(`/api/book-seats?tripId=${tripData.id}`);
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
          const seatId = `${tripData.id}-${seatNumber}`;
          const isOccupied = bookedSeats.includes(seatId);

          const gender = (bookedGenders && bookedGenders[seatId]) ? bookedGenders[seatId] : undefined;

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

    setSeats(seats);
  };

  const handleSeatClick = (seat: Seat) => {
    if (seat.isOccupied) {
      message.warning('Bu koltuk dolu!');
      return;
    }

    if (selectedSeats.find(s => s.id === seat.id)) {
      deselectSeat(seat.id);
    } else {
      if (selectedSeats.length >= 5) {
        message.warning('En fazla 5 koltuk seçebilirsiniz!');
        return;
      }
      setPendingSeat(seat);
      setGenderModalVisible(true);
    }
  };

  const handleGenderSelect = (gender: 'male' | 'female') => {
    if (pendingSeat) {
      const seatWithGender = { ...pendingSeat, gender };
      selectSeat(seatWithGender);
      setGenderModalVisible(false);
      setPendingSeat(null);
    }
  };

  const getSeatIcon = (seat: Seat) => {
    if (seat.isOccupied) {
      return seat.gender === 'male' ? <ManOutlined /> : <WomanOutlined />;
    }
    return <TeamOutlined />;
  };

  const getSeatColor = (seat: Seat) => {
    if (seat.isOccupied) {
      return seat.gender === 'male' ? '#1890ff' : '#eb2f96';
    }
    if (selectedSeats.find(s => s.id === seat.id)) {
      return '#52c41a';
    }
    return '#d9d9d9';
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    }).format(price);
  };

  const calculateTotalPrice = () => {
    return selectedSeats.length * (trip?.price || 0);
  };

  const handleBookTickets = () => {
    if (selectedSeats.length === 0) {
      message.warning('Lütfen en az bir koltuk seçin!');
      return;
    }

    if (!trip) return;

    createBooking(trip.id, selectedSeats, {
      name: user?.firstName || '',
      surname: user?.lastName || '',
      email: user?.email || '',
      phone: '',
      gender: 'male'
    }, calculateTotalPrice());

    const seatsData = encodeURIComponent(JSON.stringify(selectedSeats));
    router.push(`/payment?tripId=${trip.id}&seats=${seatsData}`);
  };

  if (loading || loadingTrip || tripsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!trip) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Alert
          message="Sefer Bulunamadı"
          description="Aradığınız sefer bulunamadı."
          type="error"
          showIcon
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => router.back()}
              type="text"
              className="mr-4"
            >
              Geri
            </Button>
            <Title level={3} className="mb-0">Sefer Detayları</Title>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={8}>
            <Card className="h-fit">
              <Title level={4} className="mb-4">Sefer Bilgileri</Title>

              <div className="space-y-4">
                <div>
                  <Title level={3} className="mb-2">
                    {trip.from} → {trip.to}
                  </Title>
                  <Text type="secondary" className="text-lg">{trip.busCompany}</Text>
                </div>

                <Divider />

                <div className="space-y-3">
                  <div className="flex items-center">
                    <CalendarOutlined className="mr-3 text-gray-400" />
                    <div>
                      <Text strong>Tarih</Text>
                      <br />
                      <Text>{dayjs(trip.date).format('DD/MM/YYYY dddd')}</Text>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <ClockCircleOutlined className="mr-3 text-gray-400" />
                    <div>
                      <Text strong>Kalkış - Varış</Text>
                      <br />
                      <Text>{trip.departureTime} - {trip.arrivalTime}</Text>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <TeamOutlined className="mr-3 text-gray-400" />
                    <div>
                      <Text strong>Koltuk Durumu</Text>
                      <br />
                      <Text>{trip.availableSeats} / {trip.totalSeats} boş koltuk</Text>
                    </div>
                  </div>
                </div>

                <Divider />

                <div className="text-center">
                  <Title level={2} className="text-blue-600 mb-2">
                    {formatPrice(trip.price)}
                  </Title>
                  <Text type="secondary">kişi başı</Text>
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={16}>
            <Card>
              <div className="flex justify-between items-center mb-6">
                <Title level={4} className="mb-0">Koltuk Seçimi</Title>
                <div className="flex items-center space-x-4">
                  <Badge count={selectedSeats.length} showZero>
                    <Text strong>Seçilen Koltuklar</Text>
                  </Badge>
                  {selectedSeats.length > 0 && (
                    <Text type="secondary">
                      Toplam: {formatPrice(calculateTotalPrice())}
                    </Text>
                  )}
                </div>
              </div>

              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <Text strong className="mb-2 block">Koltuk Durumu:</Text>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-gray-300 rounded mr-2 flex items-center justify-center">
                      <TeamOutlined />
                    </div>
                    <Text>Boş</Text>
                  </div>
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-blue-500 rounded mr-2 flex items-center justify-center text-white">
                      <ManOutlined />
                    </div>
                    <Text>Erkek</Text>
                  </div>
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-pink-500 rounded mr-2 flex items-center justify-center text-white">
                      <WomanOutlined />
                    </div>
                    <Text>Kadın</Text>
                  </div>
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-green-500 rounded mr-2 flex items-center justify-center text-white">
                      <CheckCircleOutlined />
                    </div>
                    <Text>Seçili</Text>
                  </div>
                </div>
              </div>


              <div className="mb-6">
                <div className="text-center mb-4">
                  <Text strong>Otobüs Düzeni</Text>
                </div>

                <div className="text-center mb-4">
                  <div className="inline-block bg-gray-200 px-4 py-2 rounded">
                    <Text type="secondary">ŞOFÖR</Text>
                  </div>
                </div>

                <div className="max-w-lg mx-auto">
                  {Array.from({ length: Math.ceil(seats.length / 4) }, (_, rowIndex) => (
                    <div key={rowIndex} className="flex justify-between items-center mb-4">
                      {/* Left side - 2 seats */}
                      <div className="flex space-x-2">
                        {seats
                          .filter(seat => seat.row === rowIndex + 1 && (seat.column === 1 || seat.column === 2))
                          .map(seat => (
                            <button
                              key={seat.id}
                              onClick={() => handleSeatClick(seat)}
                              disabled={seat.isOccupied}
                              className={`
                                w-12 h-12 rounded-lg border-2 flex items-center justify-center text-white font-bold
                                transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100
                                ${seat.isOccupied ? 'cursor-not-allowed' : 'cursor-pointer'}
                              `}
                              style={{
                                backgroundColor: getSeatColor(seat),
                                borderColor: selectedSeats.find(s => s.id === seat.id) ? '#52c41a' : getSeatColor(seat)
                              }}
                            >
                              {getSeatIcon(seat)}
                            </button>
                          ))}
                      </div>

                      <div className="w-8 h-12 flex items-center justify-center">
                        <div className="w-1 h-full bg-gray-300"></div>
                      </div>

                      <div className="flex space-x-2">
                        {seats
                          .filter(seat => seat.row === rowIndex + 1 && (seat.column === 3 || seat.column === 4))
                          .map(seat => (
                            <button
                              key={seat.id}
                              onClick={() => handleSeatClick(seat)}
                              disabled={seat.isOccupied}
                              className={`
                                w-12 h-12 rounded-lg border-2 flex items-center justify-center text-white font-bold
                                transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100
                                ${seat.isOccupied ? 'cursor-not-allowed' : 'cursor-pointer'}
                              `}
                              style={{
                                backgroundColor: getSeatColor(seat),
                                borderColor: selectedSeats.find(s => s.id === seat.id) ? '#52c41a' : getSeatColor(seat)
                              }}
                            >
                              {getSeatIcon(seat)}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedSeats.length > 0 && (
                <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                  <Text strong className="block mb-2">Seçilen Koltuklar:</Text>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedSeats.map(seat => (
                      <Tag key={seat.id} color="blue" className="flex items-center">
                        {seat.gender === 'male' ? <ManOutlined className="mr-1" /> : <WomanOutlined className="mr-1" />}
                        {seat.number}
                      </Tag>
                    ))}
                  </div>
                  <div className="mt-2">
                    <Text strong>
                      Toplam Tutar: {formatPrice(calculateTotalPrice())}
                    </Text>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-4">
                <Button onClick={() => router.back()}>
                  İptal
                </Button>
                <Button
                  type="primary"
                  size="large"
                  onClick={handleBookTickets}
                  disabled={selectedSeats.length === 0}
                >
                  Bilet Al ({selectedSeats.length} koltuk)
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </div>

      <Modal
        title="Cinsiyet Seçimi"
        open={genderModalVisible}
        onCancel={() => {
          setGenderModalVisible(false);
          setPendingSeat(null);
        }}
        footer={null}
        centered
      >
        <div className="text-center py-4">
          <Text className="block mb-6">
            <strong>Koltuk {pendingSeat?.number}</strong> için cinsiyet seçiniz:
          </Text>

          <div className="flex justify-center space-x-6">
            <Button
              size="large"
              onClick={() => handleGenderSelect('male')}
              className="flex items-center justify-center h-12 px-6 py-2"
            >
              <ManOutlined className="mr-2" style={{ fontSize: '18px' }} />
              <span className="text-base font-medium">Erkek</span>
            </Button>

            <Button
              size="large"
              onClick={() => handleGenderSelect('female')}
              className="flex items-center justify-center h-12 px-6 py-2"
            >
              <WomanOutlined className="mr-2" style={{ fontSize: '18px' }} />
              <span className="text-base font-medium">Kadın</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


