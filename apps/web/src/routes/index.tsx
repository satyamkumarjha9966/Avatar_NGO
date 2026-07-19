import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CircularProgress, Box } from '@mui/material';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { DashboardIndexRedirect } from '@/features/auth/DashboardIndexRedirect';
import { PublicLayout } from '@/layouts';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { HomePage } from '@/features/dashboard/pages/HomePage';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import { AboutPage, MissionPage, ContactPage } from '@/features/cms/pages/AboutPage';
import {
  BlogListPage,
  NewsListPage,
  FaqPage,
  TeamPage,
  GalleryPage,
  SuccessStoriesPage,
} from '@/features/cms/pages/PublicContentPages';
import { CmsDashboardPage } from '@/features/cms/pages/CmsDashboardPage';
import {
  BecomeMemberPage,
  MemberAdminPage,
  MemberPortalPage,
  VerifyMemberPage,
  VerifyCertificatePage,
} from '@/features/membership/pages';
import {
  DonatePage,
  DonorPortalPage,
  DonationsAdminPage,
  VerifyDonationPage,
} from '@/features/donations/pages';
import { CampaignListPage, CampaignDetailPage } from '@/features/campaigns/pages';
import { ProgramsPublicPage, ProgramsAdminPage } from '@/features/programs/pages';
import {
  VolunteerApplyPage,
  VolunteerPortalPage,
  VolunteerAdminPage,
} from '@/features/volunteers/pages';
import { FinanceDashboardPage } from '@/features/finance/pages';
import { MeetingsAdminPage } from '@/features/meetings/pages';
import { ReportsDashboardPage } from '@/features/reports/pages';
import { AuditDashboardPage } from '@/features/audit/pages';
import {
  CmsPageView,
  ProgramDetailPage,
  EventsPage,
  EventDetailPage,
  VideosPage,
  PartnersPage,
  TeamSectionPage,
  ContentDetailPage,
  ProjectsPage,
  VerifyHubPage,
} from '@/features/website/pages';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const UnauthorizedPage = lazy(() => import('@/features/auth/pages/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ChangePasswordPage = lazy(() => import('@/features/auth/pages/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })));

function PageLoader() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <CircularProgress aria-label="Loading page" />
    </Box>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="our-story" element={<CmsPageView slug="our-story" path="/our-story" fallbackTitle="Our Story" />} />
              <Route path="mission" element={<MissionPage />} />
              <Route path="management-team" element={<TeamSectionPage memberType="management" title="Management Team" subtitle="Our leadership team" path="/management-team" />} />
              <Route path="board-members" element={<TeamSectionPage memberType="board" title="Board Members" subtitle="Our governing board" path="/board-members" />} />
              <Route path="programs" element={<ProgramsPublicPage />} />
              <Route path="programs/:slug" element={<ProgramDetailPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="impact" element={<CmsPageView slug="impact" path="/impact" fallbackTitle="Our Impact" />} />
              <Route path="success-stories" element={<SuccessStoriesPage />} />
              <Route path="success-stories/:slug" element={<ContentDetailPage type="story" basePath="/success-stories" />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:slug" element={<EventDetailPage />} />
              <Route path="campaigns" element={<CampaignListPage />} />
              <Route path="campaigns/:slug" element={<CampaignDetailPage />} />
              <Route path="donate" element={<DonatePage />} />
              <Route path="become-a-member" element={<BecomeMemberPage />} />
              <Route path="verify" element={<VerifyHubPage />} />
              <Route path="verify/member/:code?" element={<VerifyMemberPage />} />
              <Route path="verify/certificate/:code?" element={<VerifyCertificatePage />} />
              <Route path="verify/donation/:receiptNumber?" element={<VerifyDonationPage />} />
              <Route path="volunteer" element={<VolunteerApplyPage />} />
              <Route path="partner-with-us" element={<PartnersPage />} />
              <Route path="annual-reports" element={<CmsPageView slug="annual-reports" path="/annual-reports" fallbackTitle="Annual Reports" />} />
              <Route path="audit-reports" element={<CmsPageView slug="audit-reports" path="/audit-reports" fallbackTitle="Audit Reports" />} />
              <Route path="financial-transparency" element={<CmsPageView slug="financial-transparency" path="/financial-transparency" fallbackTitle="Financial Transparency" />} />
              <Route path="policies" element={<CmsPageView slug="policies" path="/policies" fallbackTitle="Policies" />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="blog" element={<BlogListPage />} />
              <Route path="blog/:slug" element={<ContentDetailPage type="blog" basePath="/blog" />} />
              <Route path="news" element={<NewsListPage />} />
              <Route path="news/:slug" element={<ContentDetailPage type="news" basePath="/news" />} />
              <Route path="faqs" element={<FaqPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="gallery" element={<GalleryPage />} />
              <Route path="videos" element={<VideosPage />} />
              <Route path="privacy-policy" element={<CmsPageView slug="privacy-policy" path="/privacy-policy" fallbackTitle="Privacy Policy" />} />
              <Route path="terms" element={<CmsPageView slug="terms-and-conditions" path="/terms" fallbackTitle="Terms & Conditions" />} />
              <Route path="refund-policy" element={<CmsPageView slug="refund-policy" path="/refund-policy" fallbackTitle="Refund Policy" />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />
              <Route path="unauthorized" element={<UnauthorizedPage />} />
            </Route>

            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DashboardIndexRedirect />} />
              <Route path="admin" element={<ProtectedRoute roles={['super_admin', 'ngo_admin']}><AdminDashboardPage /></ProtectedRoute>} />
              <Route path="cms" element={<ProtectedRoute permissions={['cms.view']}><CmsDashboardPage /></ProtectedRoute>} />
              <Route path="audit" element={<ProtectedRoute permissions={['audit.view']}><AuditDashboardPage /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute permissions={['reports.view']}><ReportsDashboardPage /></ProtectedRoute>} />
              <Route path="finance" element={<ProtectedRoute permissions={['finance.view']}><FinanceDashboardPage /></ProtectedRoute>} />
              <Route path="programs" element={<ProtectedRoute permissions={['programs.view']}><ProgramsAdminPage /></ProtectedRoute>} />
              <Route path="member" element={<MemberPortalPage />} />
              <Route path="members" element={<ProtectedRoute permissions={['members.view']}><MemberAdminPage /></ProtectedRoute>} />
              <Route path="donor" element={<DonorPortalPage />} />
              <Route path="donations" element={<ProtectedRoute permissions={['donations.view']}><DonationsAdminPage /></ProtectedRoute>} />
              <Route path="volunteer" element={<VolunteerPortalPage />} />
              <Route path="volunteers" element={<ProtectedRoute permissions={['volunteers.view']}><VolunteerAdminPage /></ProtectedRoute>} />
              <Route path="meetings" element={<ProtectedRoute permissions={['meetings.view']}><MeetingsAdminPage /></ProtectedRoute>} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
