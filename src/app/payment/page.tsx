'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Card,
  Typography,
  Button,
  Row,
  Col,
  Divider,
  Tag,
  Spin,
  Alert,
  message,
  Form,
  Input,
  Select,
  Radio,
  Modal
} from 'antd';
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ManOutlined,
  WomanOutlined,
  CreditCardOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { useBooking } from '@/contexts/BookingContext';
import { BusTrip, Seat } from '@/types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;


function PaymentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, loading } = useAuth();
  const { trips, bookSeats, loadTrips, clearSelection, loading: tripsLoading } = useTrip();
  const { currentBooking, confirmBooking, loading: bookingLoading } = useBooking();
  const [trip, setTrip] = useState<BusTrip | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    const loadBookingData = async () => {
      try {
        setLoadingTrip(true);
        const tripId = searchParams.get('tripId');
        const seatsData = searchParams.get('seats');

        if (!tripId || !seatsData) {
          message.error('Geçersiz rezervasyon verisi');
          router.push('/');
          return;
        }

        const response = await fetch(`/api/bus-trips/${tripId}`);
        if (response.ok) {
          const tripData = await response.json();
          setTrip(tripData);
        } else {
          const staticData = await import('@/data/busTrips.json');
          const tripData = staticData.default.find((t: BusTrip) => t.id === tripId);
          if (tripData) {
            setTrip(tripData);
          }
        }

        const parsedSeats = JSON.parse(decodeURIComponent(seatsData));
        setSelectedSeats(parsedSeats);
      } catch (error) {
        console.error('Error loading booking data:', error);
        message.error('Rezervasyon verisi yüklenirken hata oluştu');
        router.push('/');
      } finally {
        setLoadingTrip(false);
      }
    };

    if (isAuthenticated) {
      loadBookingData();
    }
  }, [isAuthenticated, searchParams, router]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    }).format(price);
  };

  const calculateTotalPrice = () => {
    return selectedSeats.length * (trip?.price || 0);
  };

  const handlePayment = async (values: any) => {
    if (!trip || !currentBooking) return;

    try {
      const success = await confirmBooking(currentBooking.id);

      if (success) {
        message.success('Ödeme başarılı! Biletleriniz e-posta adresinize gönderildi.');
        Modal.success({
          title: 'Rezervasyon Tamamlandı!',
          content: (
            <div>
              <p><strong>Sefer:</strong> {trip.from} → {trip.to}</p>
              <p><strong>Tarih:</strong> {dayjs(trip.date).format('DD/MM/YYYY')}</p>
              <p><strong>Koltuklar:</strong> {selectedSeats.map(s => s.number).join(', ')}</p>
              <p><strong>Toplam Tutar:</strong> {formatPrice(calculateTotalPrice())}</p>
            </div>
          ),
          onOk: async () => {
            clearSelection();
            await loadTrips();
            router.push('/');
          },
        });
      } else {
        message.error('Ödeme işlemi başarısız. Lütfen tekrar deneyin.');
      }
    } catch (error) {
      console.error('Payment error:', error);
      message.error('Ödeme işlemi başarısız. Lütfen tekrar deneyin.');
    }
  };

  if (loading || loadingTrip || tripsLoading || bookingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!trip || selectedSeats.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Alert
          message="Rezervasyon Bulunamadı"
          description="Rezervasyon verisi bulunamadı."
          type="error"
          showIcon
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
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
            <Title level={3} className="mb-0">Ödeme</Title>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Row gutter={[24, 24]}>
          {/* Trip Summary */}
          <Col xs={24} lg={8}>
            <Card className="h-fit">
              <Title level={4} className="mb-4">Rezervasyon Özeti</Title>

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
                </div>
                <Divider />

                <div>
                  <Text strong className="block mb-2">Seçilen Koltuklar:</Text>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedSeats.map(seat => (
                      <Tag key={seat.id} color="blue" className="flex items-center">
                        {seat.gender === 'male' ? <ManOutlined className="mr-1" /> : <WomanOutlined className="mr-1" />}
                        {seat.number}
                      </Tag>
                    ))}
                  </div>
                </div>

                <Divider />

                <div className="text-center">
                  <div className="flex justify-between mb-2">
                    <Text>Koltuk Başına:</Text>
                    <Text>{formatPrice(trip.price)}</Text>
                  </div>
                  <div className="flex justify-between mb-2">
                    <Text>Adet:</Text>
                    <Text>{selectedSeats.length} koltuk</Text>
                  </div>
                  <Divider className="my-2" />
                  <div className="flex justify-between">
                    <Title level={3} className="mb-0">Toplam:</Title>
                    <Title level={3} className="text-blue-600 mb-0">
                      {formatPrice(calculateTotalPrice())}
                    </Title>
                  </div>
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} lg={16}>
            <Card>
              <Title level={4} className="mb-6">Ödeme Bilgileri</Title>

              <Form
                form={form}
                layout="vertical"
                onFinish={handlePayment}
                initialValues={{
                  gender: 'male'
                }}
              >
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Ad"
                      name="name"
                      rules={[{ required: true, message: 'Ad gerekli' }]}
                    >
                      <Input placeholder="Adınız" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Soyad"
                      name="surname"
                      rules={[{ required: true, message: 'Soyad gerekli' }]}
                    >
                      <Input placeholder="Soyadınız" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="E-posta"
                      name="email"
                      rules={[
                        { required: true, message: 'E-posta gerekli' },
                        { type: 'email', message: 'Geçerli e-posta adresi girin' }
                      ]}
                    >
                      <Input placeholder="ornek@email.com" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Telefon"
                      name="phone"
                      rules={[{ required: true, message: 'Telefon gerekli' }]}
                    >
                      <Input placeholder="0555 123 45 67" />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  label="Cinsiyet"
                  name="gender"
                  rules={[{ required: true, message: 'Cinsiyet seçin' }]}
                >
                  <Radio.Group>
                    <Radio value="male" className="flex items-center">
                      <ManOutlined className="mr-2" style={{ fontSize: '16px' }} />
                      Erkek
                    </Radio>
                    <Radio value="female" className="flex items-center">
                      <WomanOutlined className="mr-2" style={{ fontSize: '16px' }} />
                      Kadın
                    </Radio>
                  </Radio.Group>
                </Form.Item>

                <Divider />

                <Title level={5} className="mb-4">Ödeme Yöntemi</Title>

                <Form.Item
                  label="Kart Türü"
                  name="cardType"
                  rules={[{ required: true, message: 'Kart türü seçin' }]}
                >
                  <Select placeholder="Kart türü seçin">
                    <Option value="visa">Visa</Option>
                    <Option value="mastercard">Mastercard</Option>
                    <Option value="amex">American Express</Option>
                  </Select>
                </Form.Item>

                <Form.Item
                  label="Kart Numarası"
                  name="cardNumber"
                  rules={[
                    { required: true, message: 'Kart numarası gerekli' },
                    { pattern: /^\d{16}$/, message: '16 haneli kart numarası girin' }
                  ]}
                >
                  <Input placeholder="1234 5678 9012 3456" maxLength={16} />
                </Form.Item>

                <Row gutter={16}>
                  <Col xs={12}>
                    <Form.Item
                      label="Son Kullanma Tarihi"
                      name="expiryDate"
                      rules={[
                        { required: true, message: 'Son kullanma tarihi gerekli' },
                        { pattern: /^(0[1-9]|1[0-2])\/\d{2}$/, message: 'MM/YY formatında girin' }
                      ]}
                    >
                      <Input placeholder="MM/YY" maxLength={5} />
                    </Form.Item>
                  </Col>
                  <Col xs={12}>
                    <Form.Item
                      label="CVV"
                      name="cvv"
                      rules={[
                        { required: true, message: 'CVV gerekli' },
                        { pattern: /^\d{3}$/, message: '3 haneli CVV girin' }
                      ]}
                    >
                      <Input placeholder="123" maxLength={3} />
                    </Form.Item>
                  </Col>
                </Row>

                <Divider />

                <div className="flex justify-end space-x-4">
                  <Button onClick={() => router.back()} size="large">
                    İptal
                  </Button>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    loading={bookingLoading}
                    icon={<CreditCardOutlined />}
                  >
                    {formatPrice(calculateTotalPrice())} Öde
                  </Button>
                </div>
              </Form>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    }>
      <PaymentPageContent />
    </Suspense>
  );
}




