import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { EmployeePage } from "./pages/EmployeePage";
import { LandingPage } from "./pages/LandingPage";
import { ManagerPage } from "./pages/ManagerPage";
import { OrganizationPage } from "./pages/OrganizationPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="employee" element={<EmployeePage />} />
        <Route path="manager" element={<ManagerPage />} />
        <Route path="organization" element={<OrganizationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
