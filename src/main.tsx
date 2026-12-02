import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { FirebaseConfigErrorScreen } from './components/common/FirebaseConfigErrorScreen.tsx';
import { firebaseConfigError, firebaseConfigValidation } from './firebase.ts';
import './index.css';

// Register Service Worker in production builds only when Firebase config is valid
if (import.meta.env.PROD && !firebaseConfigError) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Service worker registration skipped:', error);
    },
  });
} else if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const registration of registrations) {
        void registration.unregister();
      }
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <>
    {firebaseConfigError ? (
      <FirebaseConfigErrorScreen validation={firebaseConfigValidation} />
    ) : (
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    )}
    <Analytics />
  </>
);
