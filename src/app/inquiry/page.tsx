'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Card,
  Typography,
  Button,
  Row,
  Col,
  Select,
  DatePicker,
  Space,
  Divider,
  Tag,
  Spin,
  Alert,
  message
} from 'antd';
import {
  SearchOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ArrowLeftOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { BusTrip } from '@/types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;

function InquiryPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, loading } = useAuth();
  const { trips, loading: tripsLoading, loadTrips, clearSelection } = useTrip();
  const [filteredTrips, setFilteredTrips] = useState<BusTrip[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [bookedSeatsCount, setBookedSeatsCount] = useState<Record<string, number>>({});
  const [searchForm, setSearchForm] = useState<{
    from: string;
    to: string;
    date: dayjs.Dayjs | null;
  }>({
    from: '',
    to: '',
    date: null,
  });

  const cities = [
    'İstanbul',
    'Ankara',
    'İzmir',
    'Bursa',
    'Antalya',
    'Adana',
    'Gaziantep',
    'Konya',
    'Trabzon',
    'Eskişehir'
  ];

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    if (isAuthenticated) {
      loadTrips();
    }
  }, [isAuthenticated]);


  useEffect(() => {
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const date = searchParams.get('date');

    if (from || to || date) {
      setSearchForm({
        from: from || '',
        to: to || '',
        date: date ? dayjs(date) : null,
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (trips.length > 0 && searchForm.from && searchForm.to && searchForm.date) {
      handleSearch();
      setHasSearched(true);
    } else {
      setFilteredTrips([]);
      setHasSearched(false);
    }
  }, [trips, searchForm.from, searchForm.to, searchForm.date]);

  useEffect(() => {
    const loadBookedSeatsCount = async () => {
      const counts: Record<string, number> = {};
      
      for (const trip of trips) {
        try {
          const response = await fetch(`/api/book-seats?tripId=${trip.id}`);
          if (response.ok) {
            const data = await response.json();
            counts[trip.id] = data.bookedSeats?.length || 0;
          }
        } catch (error) {
          console.error(`Error loading booked seats for trip ${trip.id}:`, error);
          counts[trip.id] = 0;
        }
      }
      
      setBookedSeatsCount(counts);
    };

    if (trips.length > 0) {
      loadBookedSeatsCount();
    }
  }, [trips]);

  const handleSearch = () => {
    if (!searchForm.from || !searchForm.to || !searchForm.date) {
      message.warning('Lütfen nereden, nereye ve tarih bilgilerini giriniz');
      setFilteredTrips([]);
      return;
    }

    setSearchLoading(true);

    let filtered = trips;

    filtered = filtered.filter(trip =>
      trip.from.toLowerCase().includes(searchForm.from.toLowerCase())
    );

    filtered = filtered.filter(trip =>
      trip.to.toLowerCase().includes(searchForm.to.toLowerCase())
    );

    filtered = filtered.filter(trip =>
      dayjs(trip.date).isSame(searchForm.date, 'day')
    );

    setFilteredTrips(filtered);
    setSearchLoading(false);
    setHasSearched(true);

    if (filtered.length === 0) {
      message.info('Uygun Sefer Bulunamadı');
    }
  };

  const handleBackToHome = () => {
    router.push('/');
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    }).format(price);
  };

  const getSeatStatus = (availableSeats: number, totalSeats: number) => {
    const percentage = (availableSeats / totalSeats) * 100;
    if (percentage > 50) return { color: 'green', text: 'Çok Boş' };
    if (percentage > 25) return { color: 'orange', text: 'Az Boş' };
    return { color: 'red', text: 'Dolu' };
  };

  if (loading || tripsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={handleBackToHome}
                type="text"
                className="mr-4"
              >
                Ana Sayfa
              </Button>
              <Title level={3} className="mb-0">Sefer Sorgulama</Title>
            </div>
            <div className="flex items-center space-x-4">
              <Text>Hoş geldiniz, {user?.firstName} {user?.lastName}</Text>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-8">
          <Title level={4} className="mb-4">Sefer Ara</Title>
          <Row gutter={16} align="bottom">
            <Col xs={24} sm={8} md={6}>
              <Text strong>Nereden</Text>
              <Select
                placeholder="Kalkış şehri seçin"
                value={searchForm.from || undefined}
                onChange={(value) =>
                  setSearchForm((prev) => ({ ...prev, from: value }))
                }
                showSearch
                allowClear
                className="w-full"
              >
                {cities.map((city) => (
                  <Option key={city} value={city}>
                    {city}
                  </Option>
                ))}
              </Select>
            </Col>

            <Col xs={24} sm={8} md={6}>
              <Text strong>Nereye</Text>
              <Select
                placeholder="Varış şehri seçin"
                value={searchForm.to || undefined}
                onChange={(value) =>
                  setSearchForm((prev) => ({ ...prev, to: value }))
                }
                showSearch
                allowClear
                className="w-full"
              >
                {cities.map((city) => (
                  <Option key={city} value={city}>
                    {city}
                  </Option>
                ))}
              </Select>
            </Col>

            <Col xs={24} sm={8} md={6}>
              <Text strong>Tarih</Text>
              <DatePicker
                className="w-full"
                placeholder="Tarih seçin"
                value={searchForm.date}
                onChange={(date) => setSearchForm((prev) => ({ ...prev, date }))}
                format="DD/MM/YYYY"
                disabledDate={(current) => current && current < dayjs().startOf('day')}
              />
            </Col>

            <Col xs={24} sm={24} md={6}>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleSearch}
                loading={searchLoading}
                className="w-full"
                size="large"
              >
                Ara
              </Button>
            </Col>
          </Row>
        </Card>

        <div className="space-y-4">
          {hasSearched && (
            <Title level={4}>
              Seferler ({filteredTrips.length} sonuç)
            </Title>
          )}

          {!hasSearched ? (
            <Alert
              message="Arama Yapın"
              description="Lütfen nereden, nereye ve tarih bilgilerini girerek arama yapın."
              type="info"
              showIcon
            />
          ) : filteredTrips.length === 0 ? (
            <Alert
              message="Uygun Sefer Bulunamadı"
              description="Arama kriterlerinize uygun sefer bulunamadı. Lütfen farklı kriterler deneyin."
              type="info"
              showIcon
            />
          ) : (
            <Row gutter={[16, 16]}>
              {filteredTrips.map((trip) => {
                const seatStatus = getSeatStatus(trip.availableSeats, trip.totalSeats);
                return (
                  <Col xs={24} sm={12} lg={8} key={trip.id}>
                    <Card
                      hoverable
                      className="h-full"
                      actions={[
                        <Button 
                          type="primary" 
                          key="book"
                          onClick={() => { clearSelection(); router.push(`/trip-details/${trip.id}`); }}
                        >
                          Bilet Al
                        </Button>
                      ]}
                    >
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex flex-col">
                            <Title level={5} className="mb-1">
                              {trip.from} → {trip.to}
                            </Title>
                            <Text type="secondary">{trip.busCompany}</Text>
                            <Text type="secondary">
                              <CalendarOutlined className="mr-1" />
                              {dayjs(trip.date).format('DD/MM/YYYY')}
                            </Text>
                          </div>
                          <Tag color={seatStatus.color}>
                            {seatStatus.text}
                          </Tag>
                        </div>

                        <Divider className="my-3" />

                        <div className="space-y-2">
                          <div className="flex items-center">
                            <ClockCircleOutlined className="mr-2 text-gray-400" />
                            <Text strong>{trip.departureTime}</Text>
                            <Text className="mx-2">-</Text>
                            <Text strong>{trip.arrivalTime}</Text>
                          </div>

                          <div className="flex items-center">
                            <TeamOutlined className="mr-2 text-gray-400" />
                            <Text>
                              {trip.availableSeats} / {trip.totalSeats} koltuk
                            </Text>
                          </div>
                        </div>

                        <div className="text-right">
                          <Title level={3} className="text-blue-600 mb-0">
                            {formatPrice(trip.price)}
                          </Title>
                        </div>
                      </div>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InquiryPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    }>
      <InquiryPageContent />
    </Suspense>
  );
}
