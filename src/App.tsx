import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ScanProvider } from '@/src/context/ScanContext';
import { ThemeProvider, useTheme } from '@/src/context/ThemeContext';
import AlertsPage from '@/src/pages/AlertsPage';
import DashboardPage from '@/src/pages/DashboardPage';
import LandingPage from '@/src/pages/LandingPage';
import ModelInsightsPage from '@/src/pages/ModelInsightsPage';
import ScanTrafficPage from '@/src/pages/ScanTrafficPage';
import SingleFlowAnalyzerPage from '@/src/pages/SingleFlowAnalyzerPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ScanProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/scan" element={<ScanTrafficPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/analyze" element={<SingleFlowAnalyzerPage />} />
              <Route path="/model" element={<ModelInsightsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ThemedToaster />
        </ScanProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
