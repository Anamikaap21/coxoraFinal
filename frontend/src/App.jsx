import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { SiteProvider } from './context/SiteContext';
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import { ProtectedPublicRoute, ProtectedAdminRoute } from './routes/ProtectedRoutes';
import { PageLoader } from './components/common/UI';

function SearchVisibilityPolicy() {
  const { pathname } = useLocation();

  useEffect(() => {
    const privatePrefixes = [
      '/admin',
      '/profile',
      '/saved-properties',
      '/my-enquiries',
      '/my-site-visits',
      '/my-listings',
      '/verification-status',
    ];
    const privatePaths = [
      '/login',
      '/register',
      '/register-owner',
      '/forgot-password',
      '/reset-password',
      '/unauthorized',
    ];
    const shouldHideFromSearch =
      privatePaths.includes(pathname) ||
      privatePrefixes.some((prefix) => pathname.startsWith(prefix));

    if (shouldHideFromSearch) {
      const privatePageName = pathname.startsWith('/admin')
        ? 'Admin Portal'
        : pathname === '/login'
        ? 'Sign In'
        : pathname === '/register' || pathname === '/register-owner'
        ? 'Create Account'
        : pathname === '/forgot-password' || pathname === '/reset-password'
        ? 'Password Recovery'
        : 'My Account';
      const canonicalUrl = new URL(pathname, 'https://coxoraestate.com').toString();

      let robots = document.head.querySelector('meta[name="robots"]');
      if (!robots) {
        robots = document.createElement('meta');
        robots.name = 'robots';
        document.head.appendChild(robots);
      }
      robots.content = 'noindex,follow';
      document.title = `${privatePageName} | Coxora Estate`;

      let canonical = document.head.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
    }
  }, [pathname]);

  return null;
}

// Public Pages
const HomePage = lazy(() => import('./pages/public/HomePage'));
const PropertiesPage = lazy(() => import('./pages/public/PropertiesPage'));
const PropertyDetailsPage = lazy(() => import('./pages/public/PropertyDetailsPage'));
const ListPropertyPage = lazy(() => import('./pages/public/ListPropertyPage'));
const MyListingsPage = lazy(() => import('./pages/public/MyListingsPage'));

import {
  SellPage,
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
  UnauthorizedPage,
  NotFoundPage,
} from './pages/public/StaticPages';

import {
  ProfilePage,
  SavedPropertiesPage,
  MyEnquiriesPage,
  MySiteVisitsPage,
  VerificationStatusPage,
} from './pages/public/AccountPages';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import RegisterOwnerPage from './pages/auth/RegisterOwnerPage';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/auth/PasswordPages';

// Admin Pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminPropertiesPage = lazy(() => import('./pages/admin/AdminPropertiesPage'));
const AdminPropertyFormPage = lazy(() => import('./pages/admin/AdminPropertyFormPage'));
const AdminVerificationsPage = lazy(() => import('./pages/admin/AdminVerificationsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));

import { AdminEnquiriesPage, AdminSiteVisitsPage } from './pages/admin/AdminLeadsPage';
import {
  AdminCategoriesPage,
  AdminLocationsPage,
  AdminBannersPage,
  AdminTestimonialsPage,
  AdminContentPage,
  AdminNotificationsPage,
  AdminAuditLogsPage,
  AdminSettingsPage,
} from './pages/admin/AdminCmsPages';

export default function App() {
  return (
    <BrowserRouter>
      <SearchVisibilityPolicy />
      <SiteProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3500,
                style: {
                  background: '#222222',
                  color: '#FAF7F0',
                  border: '1px solid #B68A42',
                  fontSize: '13px',
                },
              }}
            />
            <Suspense fallback={<PageLoader label="Loading Coxora Estate..." />}>
              <Routes>
                {/* Public & Authenticated Customer/Owner Routes (Same Public Layout) */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route
                    path="/buy"
                    element={<PropertiesPage defaultPurpose="For Sale" pageTitle="Properties for Sale" />}
                  />
                  <Route
                    path="/rent"
                    element={<PropertiesPage defaultPurpose="For Rent" pageTitle="Properties for Rent" />}
                  />
                  <Route path="/sell" element={<SellPage />} />
                  <Route path="/properties" element={<PropertiesPage />} />
                  <Route path="/properties/:slug" element={<PropertyDetailsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/register-owner" element={<RegisterOwnerPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/list-property" element={<ListPropertyPage />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms-and-conditions" element={<TermsPage />} />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />

                  {/* Authenticated Customer & Owner Routes */}
                  <Route
                    path="/profile"
                    element={
                      <ProtectedPublicRoute>
                        <ProfilePage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/saved-properties"
                    element={
                      <ProtectedPublicRoute>
                        <SavedPropertiesPage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/my-enquiries"
                    element={
                      <ProtectedPublicRoute>
                        <MyEnquiriesPage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/my-site-visits"
                    element={
                      <ProtectedPublicRoute>
                        <MySiteVisitsPage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/verification-status"
                    element={
                      <ProtectedPublicRoute>
                        <VerificationStatusPage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/my-listings"
                    element={
                      <ProtectedPublicRoute>
                        <MyListingsPage />
                      </ProtectedPublicRoute>
                    }
                  />
                  <Route
                    path="/my-listings/:id/edit"
                    element={
                      <ProtectedPublicRoute>
                        <ListPropertyPage editMode />
                      </ProtectedPublicRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Admin Auth — /admin ALWAYS requires fresh admin login */}
                <Route path="/admin" element={<AdminLoginPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Dedicated Admin Panel */}
                <Route
                  element={
                    <ProtectedAdminRoute>
                      <AdminLayout />
                    </ProtectedAdminRoute>
                  }
                >
                  <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                  <Route path="/admin/properties" element={<AdminPropertiesPage mode="all" title="All Properties" />} />
                  <Route path="/admin/properties/add" element={<AdminPropertyFormPage />} />
                  <Route path="/admin/properties/edit/:id" element={<AdminPropertyFormPage />} />
                  <Route
                    path="/admin/property-approvals"
                    element={<AdminPropertiesPage mode="approvals" title="Property Approval Requests" />}
                  />
                  <Route
                    path="/admin/sold-properties"
                    element={<AdminPropertiesPage mode="sold" title="Sold Properties" />}
                  />
                  <Route
                    path="/admin/rented-properties"
                    element={<AdminPropertiesPage mode="rented" title="Rented Properties" />}
                  />
                  <Route
                    path="/admin/featured-properties"
                    element={<AdminPropertiesPage mode="featured" title="Featured Properties" />}
                  />
                  <Route path="/admin/owner-verifications" element={<AdminVerificationsPage />} />
                  <Route path="/admin/users" element={<AdminUsersPage title="All Users" />} />
                  <Route path="/admin/customers" element={<AdminUsersPage roleFilter="customer" title="Customers" />} />
                  <Route
                    path="/admin/owners"
                    element={
                      <AdminUsersPage
                        roleFilter="owner"
                        verificationFilter="Approved"
                        title="Verified Property Owners"
                      />
                    }
                  />
                  <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                  <Route path="/admin/locations" element={<AdminLocationsPage />} />
                  <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
                  <Route path="/admin/site-visits" element={<AdminSiteVisitsPage />} />
                  <Route path="/admin/banners" element={<AdminBannersPage />} />
                  <Route path="/admin/testimonials" element={<AdminTestimonialsPage />} />
                  <Route path="/admin/content" element={<AdminContentPage />} />
                  <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
                  <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
                  <Route path="/admin/settings" element={<AdminSettingsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </AdminAuthProvider>
        </AuthProvider>
      </SiteProvider>
    </BrowserRouter>
  );
}
