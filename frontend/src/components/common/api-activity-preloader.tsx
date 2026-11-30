'use client';

import { IconLoader2 } from '@tabler/icons-react';
import { useSelector } from 'react-redux';
import { apiSlice } from '@/redux/api/apiSlice';

function selectEndpointActivity(state, endpointNames) {
  const apiState = state[apiSlice.reducerPath];
  if (!apiState || endpointNames.length === 0) return false;

  const queriesBusy = Object.values(apiState.queries ?? {}).some(
    (entry) =>
      entry?.status === 'pending' &&
      endpointNames.includes(entry?.endpointName)
  );

  const mutationsBusy = Object.values(apiState.mutations ?? {}).some(
    (entry) =>
      entry?.status === 'pending' &&
      endpointNames.includes(entry?.endpointName)
  );

  return queriesBusy || mutationsBusy;
}

export function ApiActivityPreloader({ endpointNames = [], children, minHeight = 'min-h-[240px]' }) {
  const busy = useSelector((state) => selectEndpointActivity(state, endpointNames));

  return (
    <div className={`relative ${minHeight}`}>
      {busy && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/75 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium text-gray-600">Please wait...</p>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

export const MANAGER_SYSTEM_ENDPOINTS = [
  'getManagers',
  'getManager',
  'createManager',
  'updateManager',
  'deleteManager',
  'toggleManagerStatus',
  'changeManagerPassword',
  'impersonateManager',
  'getAdminRoles',
  'getAdminRole',
  'createAdminRole',
  'updateAdminRole',
  'deleteAdminRole',
  'toggleAdminRoleStatus',
];
