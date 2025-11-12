import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { EmployeePage } from "./pages/EmployeePage.js";
import { ManagerPage } from "./pages/ManagerPage.js";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
  <Route index element={<Navigate to="employee" replace />} />
        <Route path="employee" element={<EmployeePage />} />
        <Route path="manager" element={<ManagerPage />} />
        <Route path="*" element={<Navigate to="/employee" replace />} />
      </Route>
    </Routes>
  );
}
