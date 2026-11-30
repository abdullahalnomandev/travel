'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useGetMeQuery, useUpdateProfileMutation } from '@/redux/fetures/auth/profile';
import { useAuthToken } from '@/hooks/useAuthToken';
import { syncUserToStorage, userToProfileForm } from '@/utils/auth';
import { getApiErrorMessage } from '@/utils/apiError';

export function useProfileForm() {
  const { token } = useAuthToken();
  const { data, isLoading, isError, refetch } = useGetMeQuery(undefined, {
    skip: !token,
  });
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const [formData, setFormData] = useState({ name: '', address: '', phone: '' });

  useEffect(() => {
    if (data?.user) {
      setFormData(userToProfileForm(data.user));
    }
  }, [data]);

  const saveProfile = async (e) => {
    e.preventDefault();

    try {
      const result = await updateProfile({
        name: formData.name.trim(),
        address: formData.address.trim(),
        phone: formData.phone.trim(),
      }).unwrap();

      toast.success(result.message || 'Profile updated successfully');
      syncUserToStorage(result.user);
      await refetch();
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
      return false;
    }
  };

  return {
    token,
    user: data?.user,
    formData,
    setFormData,
    isLoading,
    isError,
    isSaving,
    refetch,
    saveProfile,
  };
}
