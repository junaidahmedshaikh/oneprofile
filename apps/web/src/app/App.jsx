import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Spinner } from "../components/ui/Spinner";
import { AuthShell } from "../components/layout/AuthShell";
import { AppShell } from "../components/layout/AppShell";
import { ProtectedRoute } from "../routes/ProtectedRoute";
import { PublicOnlyRoute } from "../routes/PublicOnlyRoute";
import { OnboardingShell } from "../components/onboarding/OnboardingShell";

// Pages load on demand so visitors to a public profile don't download the whole app.
const LoginPage = lazy(() => import("../pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import("../pages/SignupPage").then((m) => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() => import("../pages/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("../pages/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
const OtpPage = lazy(() => import("../pages/OtpPage").then((m) => ({ default: m.OtpPage })));
const VerificationPage = lazy(() => import("../pages/VerificationPage").then((m) => ({ default: m.VerificationPage })));
const DashboardPage = lazy(() => import("../pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const OnboardingPage = lazy(() => import("../pages/OnboardingPage").then((m) => ({ default: m.OnboardingPage })));
const IdentityPage = lazy(() => import("../pages/IdentityPage").then((m) => ({ default: m.IdentityPage })));
const PublicProfilePage = lazy(() => import("../pages/PublicProfilePage").then((m) => ({ default: m.PublicProfilePage })));
const DigitalCardPage = lazy(() => import("../pages/DigitalCardPage").then((m) => ({ default: m.DigitalCardPage })));
const LandingPage = lazy(() => import("../pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const PricingPage = lazy(() => import("../pages/PricingPage").then((m) => ({ default: m.PricingPage })));
const LeadsPage = lazy(() => import("../pages/LeadsPage").then((m) => ({ default: m.LeadsPage })));
const TemplatesPage = lazy(() => import("../pages/TemplatesPage").then((m) => ({ default: m.TemplatesPage })));

export function App() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen grid place-items-center bg-[#FAFAF7]">
          <Spinner />
        </div>
      }
    >
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route
          element={
            <AuthShell
              eyebrow="Authentication"
              title="Secure access for modern business identity."
              subtitle="Login, signup, OTP, verification, and recovery flows designed for enterprise-grade trust and clarity."
            />
          }
        >
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/otp" element={<OtpPage />} />
        </Route>
      </Route>

      <Route
        element={
          <AuthShell
            eyebrow="Verification"
            title="Confirm your identity."
            subtitle="Finish activating your account with secure email or phone verification."
          />
        }
      >
        <Route path="/verify" element={<VerificationPage />} />
      </Route>

      {/* Public profile page route */}
      <Route path="/p/:slug" element={<PublicProfilePage />} />
      <Route path="/p/:slug/card" element={<DigitalCardPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<OnboardingShell />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/identity" element={<IdentityPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
        </Route>
      </Route>

      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/" element={<LandingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
