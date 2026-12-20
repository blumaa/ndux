import { RouterProvider } from 'react-router';
import { Analytics } from '@vercel/analytics/react';
import { Provider } from './provider';
import { queryClient, router } from './router';

export function App() {
  return (
    <Provider client={queryClient}>
      <RouterProvider router={router} />
      <Analytics />
    </Provider>
  );
}
