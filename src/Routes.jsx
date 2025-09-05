import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
import AppInitializer from "./components/AppInitializer";
import NotFound from "pages/NotFound";
import QRCodeScanner from './pages/qr-code-scanner';
import TimeHistoryAnalytics from './pages/time-history-analytics';
import LoginPage from './pages/login';
import EnterpriseAdministration from './pages/enterprise-administration';
import WorkspaceManagement from './pages/workspace-management';
import TimeCorrectionsApprovals from './pages/time-corrections-approvals';
import EmployeeDashboard from './pages/employee-dashboard';
import WorkSessionManagement from './pages/work-session-management';
import ReportingAnalytics from './pages/reporting-analytics';
import SupervisorDashboard from './pages/supervisor-dashboard';
import SetupPage from './pages/setup';
import DepartmentManagement from './pages/department-management';

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <AppInitializer>
          <RouterRoutes>
            {/* Define your route here */}
            <Route path="/" element={<LoginPage />} />
            <Route path="/qr-code-scanner" element={<QRCodeScanner />} />
            <Route path="/time-history-analytics" element={<TimeHistoryAnalytics />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route path="/enterprise-administration" element={<EnterpriseAdministration />} />
            <Route path="/workspace-management" element={<WorkspaceManagement />} />
            <Route path="/time-corrections-approvals" element={<TimeCorrectionsApprovals />} />
            <Route path="/employee-dashboard" element={<EmployeeDashboard />} />
            <Route path="/work-session-management" element={<WorkSessionManagement />} />
            <Route path="/reporting-analytics" element={<ReportingAnalytics />} />
            <Route path="/supervisor-dashboard" element={<SupervisorDashboard />} />
            <Route path="/department-management" element={<DepartmentManagement />} />
            <Route path="*" element={<NotFound />} />
          </RouterRoutes>
        </AppInitializer>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;
