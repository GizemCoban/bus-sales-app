'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Form, Input, Button, Card, Typography, Alert, Select, DatePicker, message } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, CalendarOutlined } from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;

export default function RegisterPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const { register, loading, error, isAuthenticated } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const onFinish = async (values: any) => {
    setIsSubmitting(true);
    
    // Format birth date
    const formattedValues = {
      ...values,
      birthDate: values.birthDate.format('YYYY-MM-DD'),
    };

    const success = await register(formattedValues);
    setIsSubmitting(false);
    
    if (success) {
      message.success('Kayıt başarılı! Giriş sayfasına yönlendiriliyorsunuz...');
      setTimeout(() => {
        router.push('/login');
      }, 1500);
    }
  };

  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Title level={2}>Kayıt Ol</Title>
          <Text type="secondary">Yeni hesap oluşturun</Text>
        </div>

        <Card className="shadow-lg">
          {error && (
            <Alert
              message="Hata"
              description={error}
              type="error"
              showIcon
              className="mb-4"
            />
          )}

          <Form
            form={form}
            name="register"
            onFinish={onFinish}
            layout="vertical"
            size="large"
            initialValues={{
              gender: 'male',
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                name="firstName"
                label="Ad"
                rules={[
                  { required: true, message: 'Adınızı giriniz!' },
                  { min: 2, message: 'Ad en az 2 karakter olmalıdır!' },
                ]}
              >
                <Input
                  prefix={<UserOutlined className="text-gray-400" />}
                  placeholder="Adınız"
                />
              </Form.Item>

              <Form.Item
                name="lastName"
                label="Soyad"
                rules={[
                  { required: true, message: 'Soyadınızı giriniz!' },
                  { min: 2, message: 'Soyad en az 2 karakter olmalıdır!' },
                ]}
              >
                <Input
                  prefix={<UserOutlined className="text-gray-400" />}
                  placeholder="Soyadınız"
                />
              </Form.Item>
            </div>

            <Form.Item
              name="email"
              label="E-posta"
              rules={[
                { required: true, message: 'E-posta adresinizi giriniz!' },
                { type: 'email', message: 'Geçerli bir e-posta adresi giriniz!' },
              ]}
            >
              <Input
                prefix={<MailOutlined className="text-gray-400" />}
                placeholder="E-posta adresiniz"
                type="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Şifre"
              rules={[
                { required: true, message: 'Şifrenizi giriniz!' },
                { min: 6, message: 'Şifre en az 6 karakter olmalıdır!' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-gray-400" />}
                placeholder="Şifreniz"
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Şifre Tekrar"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Şifrenizi tekrar giriniz!' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Şifreler eşleşmiyor!'));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-gray-400" />}
                placeholder="Şifrenizi tekrar giriniz"
              />
            </Form.Item>

            <Form.Item
              name="gender"
              label="Cinsiyet"
              rules={[{ required: true, message: 'Cinsiyet seçiniz!' }]}
            >
              <Select placeholder="Cinsiyet seçiniz">
                <Option value="male">Erkek</Option>
                <Option value="female">Kadın</Option>
                <Option value="other">Diğer</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="birthDate"
              label="Doğum Tarihi"
              rules={[
                { required: true, message: 'Doğum tarihinizi seçiniz!' },
                {
                  validator(_, value) {
                    if (!value) {
                      return Promise.resolve();
                    }
                    const age = dayjs().diff(dayjs(value), 'year');
                    if (age < 18) {
                      return Promise.reject(new Error('18 yaşından küçükler kayıt olamaz!'));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker
                className="w-full"
                placeholder="Doğum tarihinizi seçiniz"
                format="DD/MM/YYYY"
                disabledDate={(current) => current && current > dayjs().endOf('day')}
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                className="w-full"
                loading={isSubmitting || loading}
                size="large"
              >
                Kayıt Ol
              </Button>
            </Form.Item>
          </Form>

          <div className="text-center mt-4">
            <Text>
              Zaten hesabınız var mı?{' '}
              <Link href="/login" className="text-blue-600 hover:text-blue-800">
                Giriş yapın
              </Link>
            </Text>
          </div>
        </Card>
      </div>
    </div>
  );
}

