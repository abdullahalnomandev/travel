'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  IconX,
  IconMail,
  IconLock,
  IconUser,
  IconEye,
  IconEyeOff,
} from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';
import { useLoginMutation } from '@/redux/fetures/auth/login';
import { useSignUpMutation } from '@/redux/fetures/auth/signUp';
import { useRouter } from 'next/navigation';
import DevLoginQuickFill from '@/components/auth/DevLoginQuickFill';
import { getApiErrorMessage } from '@/utils/apiError';

export default function LoginRegister({ isOpen, onClose }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [loginUser, { isLoading: isLoginLoading }] = useLoginMutation();
  const [signUpUser, { isLoading: isSignUpLoading }] = useSignUpMutation();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      name: '',
      email: '',
      password: '',
    });
    setShowPassword(false);
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const updateField = (field) => (e) => {
    setFormData((current) => ({ ...current, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload =
        mode === 'login'
          ? {
            email: formData.email.trim(),
            password: formData.password,
          }
          : {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            role: 'user',
          };

      const result = mode === 'login'
        ? await loginUser(payload).unwrap()
        : await signUpUser(payload).unwrap();

      const { persistAuthSession } = await import('@/utils/authSession');
      const { setClientLoggedIn } = await import('@/lib/auth/client-session');
      persistAuthSession(result.token, result.user);
      setClientLoggedIn(true, result.user.email);
      toast.success(result.message || (mode === 'login' ? 'Logged in successfully' : 'Registered successfully'));
      if (mode === 'register' && result.debug_verify_url) {
        console.info('Email verification URL:', result.debug_verify_url);
      }
      setFormData({
        name: '',
        email: '',
        password: '',
      });
      setMode('login');
      onClose();
      if (result.user.role === 'user') {
        router.push('/user/profile');
      } else if (result.user.role === 'admin' || result.user.role === 'manager') {
        router.push('/admin');
      } else {
        router.push('/user/profile');
      }
    } catch (error) {
      const fallback =
        mode === 'login'
          ? 'Invalid email or password.'
          : 'Something went wrong. Please try again.';
      toast.error(getApiErrorMessage(error, fallback));
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-900"
        >
          <IconX size={18} />
        </button>

        <div className="px-6 pb-8 pt-10 sm:px-8">
          {/* Header */}
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold text-gray-900">
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              {mode === 'login'
                ? 'Log in to manage your bookings and tours'
                : 'Sign up to start booking your next adventure'}
            </p>
          </div>

          {/* Tabs */}
          <div className="mb-6 flex rounded-full bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-all ${mode === 'login'
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-all ${mode === 'register'
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              Register
            </button>
          </div>

          {mode === 'login' && (
            <DevLoginQuickFill
              className="mb-1"
              onSelect={(preset) => {
                setFormData((current) => ({
                  ...current,
                  email: preset.email,
                  password: preset.password,
                }));
                setShowPassword(true);
              }}
            />
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <div className="relative">
                  <IconUser
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={updateField('name')}
                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-11 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <div className="relative">
                <IconMail
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={updateField('email')}
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-11 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <IconLock
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={updateField('password')}
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-11 pr-11 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  onClick={onClose}
                  className="text-sm font-medium text-primary hover:opacity-80"
                >
                  Forgot password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoginLoading || isSignUpLoading}
              className="mt-1 w-full rounded-xl button-gradient py-3 text-sm font-semibold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoginLoading || isSignUpLoading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Log In'
                  : 'Create Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-medium text-gray-400">OR CONTINUE WITH</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          {/* Social login */}
          <div className="flex gap-3">
            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              {/* <IconBrandGoogleFilled size={18} className="text-red-500" /> */}
              <Image alt="image" className='w-4 h-4 rounded-full' src={'https://img.icons8.com/?size=48&id=V5cGWnc9R4xj&format=png'} height={10} width={10} />
              Google
            </button>
            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              {/* <IconBrandFacebookFilled size={18} className="text-blue-600" /> */}
              <Image alt="image" className='w-4 h-4 rounded-full' src={'https://img.icons8.com/?size=48&id=118497&format=png'} height={10} width={10} />
              Facebook
            </button>
          </div>

          {/* Footer switch link */}
          <p className="mt-6 text-center text-sm text-gray-500">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="font-semibold text-primary hover:opacity-80"
            >
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
