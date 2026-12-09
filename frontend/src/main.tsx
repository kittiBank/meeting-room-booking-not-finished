import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiProvider } from './api/ApiProvider';
import { USE_MOCK, createApi } from './api';
import { DEMO_CANCEL_CODE } from './api/mock/seed';
import { App } from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('#root not found');

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ApiProvider api={createApi()}>
        <App
          mockHint={
            USE_MOCK ? `รหัสยกเลิกของข้อมูลตัวอย่าง: ${DEMO_CANCEL_CODE}` : undefined
          }
        />
      </ApiProvider>
    </QueryClientProvider>
  </StrictMode>,
);
