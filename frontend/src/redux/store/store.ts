import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from '../api/apiSlice';
import '@/redux/fetures/orders/orderApi';
import '@/redux/fetures/admin/managersApi';
import '@/redux/fetures/admin/rolesApi';
import '@/redux/fetures/admin/toursApi';
import '@/redux/fetures/admin/tourApprovalsApi';
import '@/redux/fetures/admin/settingsApi';
import '@/redux/fetures/admin/blogApi';
import '@/redux/fetures/blog/blogApi';
import '@/redux/fetures/tours/publicToursApi';
import '@/redux/fetures/settings/publicSettingsApi';
import '@/redux/fetures/admin/ordersApi';
import '@/redux/fetures/admin/refundRequestsApi';
import '@/redux/fetures/admin/messagesApi';
import '@/redux/fetures/admin/newsletterApi';
import '@/redux/fetures/admin/paymentsApi';
import '@/redux/fetures/admin/customersApi';
import '@/redux/fetures/admin/couponsApi';
import '@/redux/fetures/admin/categoriesApi';
import '@/redux/fetures/admin/sitePagesApi';
import '@/redux/fetures/sitePages/publicSitePagesApi';
import '@/redux/fetures/admin/bokunApi';
import '@/redux/fetures/admin/activityLogsApi';
import '@/redux/fetures/admin/dashboardApi';
import '@/redux/fetures/admin/analyticsApi';
import '@/redux/fetures/admin/reviewsApi';
import '@/redux/fetures/admin/walletApi';
import '@/redux/fetures/notifications/notificationsApi';
import '@/redux/fetures/notifications/notificationPreferencesApi';
import '@/redux/fetures/auth/login';
import '@/redux/fetures/contact/contactApi';

const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
});

export default store;
