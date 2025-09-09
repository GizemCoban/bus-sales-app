'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Form, Input, Button, Card, Typography, Alert, Spin } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

const { Title, Text } = Typography;

export default function LoginPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const { login, loading, error, isAuthenticated, clearError } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    clearError();
  }, []);

  const onFinish = async (values: { email: string; password: string }) => {
    setIsSubmitting(true);
    const success = await login(values.email, values.password);
    setIsSubmitting(false);

    if (success) {
      router.push('/');
    }
  };

  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Title level={2}>Giriş Yap</Title>
          <Text type="secondary">Hesabınıza giriş yapın</Text>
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
            name="login"
            onFinish={onFinish}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="email"
              label="E-posta"
              rules={[
                { required: true, message: 'E-posta adresinizi giriniz!' },
                { type: 'email', message: 'Geçerli bir e-posta adresi giriniz!' },
              ]}
            >
              <Input
                prefix={<UserOutlined className="text-gray-400" />}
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

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                className="w-full"
                loading={isSubmitting || loading}
                size="large"
              >
                Giriş Yap
              </Button>
            </Form.Item>
          </Form>

          <div className="text-center mt-4">
            <Text>
              Hesabınız yok mu?{' '}
              <Link href="/register" className="text-blue-600 hover:text-blue-800" onClick={() => clearError()}>
                Kayıt olun
              </Link>
            </Text>
          </div>
        </Card>
      </div>
    </div>
  );
}

