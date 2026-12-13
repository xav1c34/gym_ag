import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './index.css';
import { attachPwaLifecycleListeners } from './services/pwaUpdate';
import { useAppStore } from './stores/appStore';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

  const markUpdateReady = () => {
    if (updateSWFn) {
      useAppStore.getState().setSwUpdateAvailable(updateSWFn);
    } else {
      useAppStore.setState({ swNeedRefresh: true });
    }
  };

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      markUpdateReady();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      useAppStore.getState().setSwRegistration(registration);

      if (registration.waiting && navigator.serviceWorker.controller) {
        markUpdateReady();
      }

      void useAppStore.getState().checkForSwUpdates(false);
    }
  });

  if (updateSWFn && useAppStore.getState().swNeedRefresh && !useAppStore.getState().swUpdateFn) {
    useAppStore.getState().setSwUpdateAvailable(updateSWFn);
  }

  attachPwaLifecycleListeners({
    onWakeCheck: () => {
      void useAppStore.getState().checkForSwUpdates(false);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
