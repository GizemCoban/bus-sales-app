'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  Typography,
  Button,
  Row,
  Col,
  Select,
  DatePicker,
  Spin,
  message
} from 'antd';
import {
  SearchOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;

export default function HomePage() {
  const router = useRouter();
  const { user, logout, isAuthenticated, loading } = useAuth();
  const { loading: tripsLoading, loadTrips } = useTrip();
  const [searchLoading, setSearchLoading] = useState(false);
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



  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  // Load bus trips data
  useEffect(() => {
    if (isAuthenticated) {
      loadTrips();
    }
  }, [isAuthenticated]);

  const handleSearch = () => {
    // Check if all required fields are filled
    if (!searchForm.from || !searchForm.to || !searchForm.date) {
      message.warning('Lütfen nereden, nereye ve tarih bilgilerini giriniz');
      return;
    }

    // Build query parameters for the inquiry page
    const params = new URLSearchParams();
    params.append('from', searchForm.from);
    params.append('to', searchForm.to);
    params.append('date', searchForm.date.format('YYYY-MM-DD'));

    // Redirect to inquiry page with search parameters
    router.push(`/inquiry?${params.toString()}`);
  };


  const handleLogout = () => {
    logout();
    message.success('Başarıyla çıkış yapıldı');
    router.push('/login');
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
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Title level={3} className="mb-0">Otobüs Satış Uygulaması</Title>
            </div>
            <div className="flex items-center space-x-4">
              <Text>Hoş geldiniz, {user?.firstName} {user?.lastName}</Text>
              <Button
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                type="text"
              >
                Çıkış
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Section */}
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

        {/* Welcome Message */}
        <Card className="mt-8">
          <div className="text-center py-8">
            <Title level={2} className="text-gray-600">
              Otobüs Bileti Arama
            </Title>
            <Text className="text-lg text-gray-500">
              Yukarıdaki formu doldurarak sefer aramaya başlayabilirsiniz
            </Text>
          </div>
        </Card>
      </div>
    </div>
  );
}