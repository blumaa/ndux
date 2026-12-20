import { createBrowserRouter } from 'react-router';
import { createQueryClient } from './queryClient';
import { createRoutes } from './routes';

/* Module scope: one router + one cache for the app's life (react-router data mode guidance; TanStack "router loaders"). */
export const queryClient = createQueryClient();
export const router = createBrowserRouter(createRoutes(queryClient));
