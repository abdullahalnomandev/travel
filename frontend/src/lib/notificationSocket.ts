'use client';

import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
const REVERB_KEY = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
const REVERB_HOST = process.env.NEXT_PUBLIC_REVERB_HOST || '127.0.0.1';
const REVERB_PORT = Number(process.env.NEXT_PUBLIC_REVERB_PORT || 8080);
const REVERB_SCHEME = process.env.NEXT_PUBLIC_REVERB_SCHEME || 'http';

let echo = null;
let activeToken = null;
let activeUserId = null;
let notificationHandler = null;
const connectionListeners = new Set();

function notifyConnectionListeners(connected) {
  connectionListeners.forEach((listener) => {
    try {
      listener(connected);
    } catch {
      // ignore listener errors
    }
  });
}

export function onSocketConnectionChange(listener) {
  connectionListeners.add(listener);

  return () => {
    connectionListeners.delete(listener);
  };
}

export function isNotificationSocketConnected() {
  return echo?.connector?.pusher?.connection?.state === 'connected';
}

export function getNotificationSocket() {
  return echo;
}

async function fetchCurrentUserId(token) {
  const response = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();

  return payload?.user?.id ?? null;
}

function bindConnectionEvents(instance) {
  const connection = instance.connector.pusher.connection;

  connection.bind('connected', () => {
    notifyConnectionListeners(true);
  });

  connection.bind('disconnected', () => {
    notifyConnectionListeners(false);
  });

  connection.bind('error', () => {
    notifyConnectionListeners(false);
  });
}

function subscribeToUserChannel(instance, userId) {
  instance
    .private(`App.Models.User.${userId}`)
    .listen('.notification', (payload) => {
      if (typeof notificationHandler === 'function') {
        notificationHandler(payload);
      }
    });
}

export async function connectNotificationSocket(token, onNotification) {
  if (!token || typeof window === 'undefined' || !REVERB_KEY) {
    return null;
  }

  notificationHandler = onNotification;

  const userId = await fetchCurrentUserId(token);

  if (!userId) {
    notifyConnectionListeners(false);
    return null;
  }

  if (echo && activeToken === token && activeUserId === userId) {
    return echo;
  }

  disconnectNotificationSocket();

  window.Pusher = Pusher;

  echo = new Echo({
    broadcaster: 'reverb',
    key: REVERB_KEY,
    wsHost: REVERB_HOST,
    wsPort: REVERB_PORT,
    wssPort: REVERB_PORT,
    forceTLS: REVERB_SCHEME === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  });

  activeToken = token;
  activeUserId = userId;

  bindConnectionEvents(echo);
  subscribeToUserChannel(echo, userId);

  return echo;
}

export function disconnectNotificationSocket() {
  if (echo) {
    echo.disconnect();
    echo = null;
    activeToken = null;
    activeUserId = null;
    notificationHandler = null;
    notifyConnectionListeners(false);
  }
}
