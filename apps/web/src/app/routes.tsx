import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType, ReactElement } from 'react';
import { data, type RouteObject } from 'react-router';
import { RouteError } from './RouteError';
import { PublicSite } from './PublicSite';
import { rootRedirectLoader } from './langRoute';
import { postLoader, publicLoader } from './publicLoader';

/* Each page is its own chunk via react-router `lazy`. Data router fetches the module while matching,
   before render: no Suspense fallback, no flash. `key` because pages export named components;
   `wrap` keeps gates in this table while the page still loads on demand. (comphq-v3 pattern) */
function lazyPage<K extends string>(
  load: () => Promise<Record<K, ComponentType>>,
  key: K,
  wrap: (page: ReactElement) => ReactElement = (page) => page,
) {
  return async () => {
    const Page: ComponentType = (await load())[key];
    return { Component: () => wrap(<Page />) };
  };
}

/* Whole /admin tree is lazy: supabase-js, Tiptap and admin pages stay out of the public entry. */
function adminRoutes(): RouteObject {
  return {
    path: '/admin',
    lazy: async () => ({ Component: (await import('./AdminSite')).AdminRoot }),
    children: [
      { path: 'login', lazy: lazyPage(() => import('@/features/auth/pages/LoginPage'), 'LoginPage') },
      {
        lazy: async () => ({ Component: (await import('./AdminSite')).AdminSite }),
        children: [
          {
            errorElement: <RouteError />,
            children: [
              { index: true, lazy: lazyPage(() => import('@/features/admin/pages/AdminHome'), 'AdminHome') },
              { path: 'content/:resource', lazy: lazyPage(() => import('@/features/admin/pages/ResourcePage'), 'ResourcePage') },
              {
                path: 'content/:resource/new',
                lazy: lazyPage(() => import('@/features/admin/pages/ResourceEditPage'), 'ResourceEditPage'),
              },
              {
                path: 'content/:resource/:key',
                lazy: lazyPage(() => import('@/features/admin/pages/ResourceEditPage'), 'ResourceEditPage'),
              },
              { path: 'settings', lazy: lazyPage(() => import('@/features/admin/pages/SettingsPage'), 'SettingsPage') },
              { path: 'copy', lazy: lazyPage(() => import('@/features/admin/pages/CopyPage'), 'CopyPage') },
              { path: 'media', lazy: lazyPage(() => import('@/features/admin/pages/MediaPage'), 'MediaPage') },
              { path: 'inbox', lazy: lazyPage(() => import('@/features/admin/pages/InboxPage'), 'InboxPage') },
              // FullCalendar lives in this chunk only.
              {
                path: 'appointments',
                lazy: lazyPage(() => import('@/features/appointments/pages/AppointmentsPage'), 'AppointmentsPage'),
              },
              {
                path: 'appointments/new',
                lazy: lazyPage(() => import('@/features/appointments/pages/NewAppointmentPage'), 'NewAppointmentPage'),
              },
              {
                path: 'appointments/:id',
                lazy: lazyPage(() => import('@/features/appointments/pages/AppointmentPage'), 'AppointmentPage'),
              },
              { path: 'clients', lazy: lazyPage(() => import('@/features/appointments/pages/ClientsPage'), 'ClientsPage') },
              { path: 'clients/:key', lazy: lazyPage(() => import('@/features/appointments/pages/ClientPage'), 'ClientPage') },
              { path: 'booking-settings', lazy: lazyPage(() => import('./BookingSettingsPage'), 'BookingSettingsPage') },
              notFoundRoute,
            ],
          },
        ],
      },
    ],
  };
}

function notFound(): never {
  throw data('Not found', { status: 404 });
}

/* Loader always throws to the nearest errorElement; element null says so explicitly (no router warning). */
const notFoundRoute: RouteObject = { path: '*', loader: notFound, element: null };

/* Outer pathless route = app floor: render throw, stale chunk or unknown URL all land on RouteError.
   Outer one has no site chrome, so it brings its own main landmark.
   Inner pathless route under PublicSite catches page errors inside the site chrome (layout owns main).
   HydrateFallback renders nothing during the first loader run: index.html already paints the paper colour. */
export function createRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      HydrateFallback: () => null,
      errorElement: (
        <main id="main">
          <RouteError />
        </main>
      ),
      children: [
        // Loader always redirects; element null says so explicitly.
        { path: '/', loader: rootRedirectLoader, element: null },
        adminRoutes(),
        {
          path: '/:lang',
          loader: publicLoader(queryClient),
          element: <PublicSite />,
          children: [
            {
              errorElement: <RouteError />,
              children: [
                { index: true, lazy: lazyPage(() => import('@/features/site/pages/HomePage'), 'HomePage') },
                { path: 'services', lazy: lazyPage(() => import('@/features/services/pages/ServicesPage'), 'ServicesPage') },
                { path: 'benefits', lazy: lazyPage(() => import('@/features/benefits/pages/BenefitsPage'), 'BenefitsPage') },
                { path: 'classes', lazy: lazyPage(() => import('@/features/classes/pages/ClassesPage'), 'ClassesPage') },
                { path: 'about', lazy: lazyPage(() => import('@/features/about/pages/AboutPage'), 'AboutPage') },
                { path: 'faqs', lazy: lazyPage(() => import('@/features/faq/pages/FaqsPage'), 'FaqsPage') },
                { path: 'writings', lazy: lazyPage(() => import('@/features/writings/pages/WritingsPage'), 'WritingsPage') },
                {
                  path: 'writings/:slug',
                  loader: postLoader(queryClient),
                  lazy: lazyPage(() => import('@/features/writings/pages/PostPage'), 'PostPage'),
                },
                { path: 'contact', lazy: lazyPage(() => import('@/features/contact/pages/ContactPage'), 'ContactPage') },
                { path: 'book', lazy: lazyPage(() => import('@/features/booking/pages/BookPage'), 'BookPage') },
                { path: 'manage', lazy: lazyPage(() => import('@/features/booking/pages/ManagePage'), 'ManagePage') },
                notFoundRoute,
              ],
            },
          ],
        },
      ],
    },
  ];
}
