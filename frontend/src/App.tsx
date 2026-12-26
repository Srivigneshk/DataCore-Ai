import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { IntakeWizardPage } from './pages/IntakeWizardPage';
import { AnalysisReportPage } from './pages/AnalysisReportPage';
import { ComparePage } from './pages/ComparePage';
import { CalculatorPage } from './pages/CalculatorPage';
import { ConsultantPage } from './pages/ConsultantPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#040711] text-slate-100">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/analyze" element={<ConsultantPage />} />
              <Route path="/wizard" element={<IntakeWizardPage />} />
              <Route path="/analysis" element={<AnalysisReportPage />} />
              <Route path="/analysis/:id" element={<AnalysisReportPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/consultant" element={<ConsultantPage />} />
              <Route path="/dashboard" element={<CustomerDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
