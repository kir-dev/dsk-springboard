import { QueryClientProvider } from '@tanstack/react-query';
import { type CSSProperties, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { createQueryClient } from './api/queryClient';
import './index.css';
import { startPlausible } from './lib/plausible';
import { createRoutes } from './routes';

startPlausible();

const queryClient = createQueryClient();
const router = createBrowserRouter(createRoutes(queryClient));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        richColors
        closeButton
        position="top-center"
        containerAriaLabel="Értesítések"
        // Only the background of a message is colored.
        style={{ '--success-text': 'var(--foreground)', '--error-text': 'var(--foreground)' } as CSSProperties}
      />
    </QueryClientProvider>
  </StrictMode>,
);
