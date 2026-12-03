import { Navigate, Route, Routes } from 'react-router'
import { comingSoonPages } from './data/site.js'
import AppLayout from './layouts/AppLayout.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import RoleGate from './layouts/RoleGate.jsx'
import AboutPage from './pages/AboutPage.jsx'
import AddStudentPage from './pages/AddStudentPage.jsx'
import EditStudentPage from './pages/EditStudentPage.jsx'
import EventPage from './pages/EventPage.jsx'
import IssuancePage from './pages/IssuancePage.jsx'
import IssuancesPage from './pages/IssuancesPage.jsx'
import HomePage from './pages/HomePage.jsx'
import GateMonitorPage from './pages/guard/GateMonitorPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MessagePage from './pages/MessagePage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import NewPasswordPage from './pages/NewPasswordPage.jsx'
import EnrollPage from './pages/adviser/EnrollPage.jsx'
import MySectionPage from './pages/adviser/MySectionPage.jsx'
import PrintQrPage from './pages/adviser/PrintQrPage.jsx'
import AttendancePage from './pages/principal/AttendancePage.jsx'
import GuardsPage from './pages/principal/GuardsPage.jsx'
import ManageIssuancesPage from './pages/principal/ManageIssuancesPage.jsx'
import NoClassDaysPage from './pages/principal/NoClassDaysPage.jsx'
import PasswordsPage from './pages/principal/PasswordsPage.jsx'
import PrincipalDashboard from './pages/principal/PrincipalDashboard.jsx'
import AdvisersPage from './pages/registrar/AdvisersPage.jsx'
import ImportPage from './pages/registrar/ImportPage.jsx'
import RegistrarDashboard from './pages/registrar/RegistrarDashboard.jsx'
import SchoolYearsPage from './pages/registrar/SchoolYearsPage.jsx'
import SectionsPage from './pages/registrar/SectionsPage.jsx'
import StudentPage from './pages/registrar/StudentPage.jsx'
import StudentsPage from './pages/registrar/StudentsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/issuances/memorandum" element={<IssuancesPage key="memorandum" type="memorandum" />} />
        <Route path="/issuances/orders" element={<IssuancesPage key="order" type="order" />} />
        <Route path="/issuances/memorandum/:year/:number" element={<IssuancePage type="memorandum" />} />
        <Route path="/issuances/orders/:year/:number" element={<IssuancePage type="order" />} />
        <Route path="/events/:slug" element={<EventPage />} />
        <Route path="/faculty" element={<LoginPage />} />
        <Route path="/faculty/new-password" element={<NewPasswordPage />} />
        {comingSoonPages.map((page) => (
          <Route
            key={page.to}
            path={page.to}
            element={<MessagePage title={page.label} message="This page is coming soon." />}
          />
        ))}
        <Route
          path="*"
          element={<MessagePage title="Page not found" message="The page you are looking for does not exist." />}
        />
      </Route>

      <Route path="/registrar" element={<AppLayout role="registrar" />}>
        <Route index element={<RegistrarDashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentPage />} />
        <Route path="students/:id/edit" element={<EditStudentPage />} />
        <Route path="add-student" element={<AddStudentPage />} />
        <Route path="import" element={<ImportPage />} />
        <Route path="advisers" element={<AdvisersPage />} />
        <Route path="sections" element={<SectionsPage />} />
        <Route path="school-years" element={<SchoolYearsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/registrar" replace />} />
      </Route>

      <Route path="/adviser" element={<AppLayout role="adviser" />}>
        <Route index element={<MySectionPage />} />
        <Route path="enroll" element={<EnrollPage />} />
        <Route path="add-student" element={<AddStudentPage />} />
        <Route path="qr-codes" element={<PrintQrPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="students/:id/edit" element={<EditStudentPage />} />
        <Route path="*" element={<Navigate to="/adviser" replace />} />
      </Route>

      <Route path="/principal" element={<AppLayout role="principal" />}>
        <Route index element={<PrincipalDashboard />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="no-class-days" element={<NoClassDaysPage />} />
        <Route path="issuances" element={<ManageIssuancesPage />} />
        <Route path="guards" element={<GuardsPage />} />
        <Route path="passwords" element={<PasswordsPage />} />
        <Route path="*" element={<Navigate to="/principal" replace />} />
      </Route>

      <Route
        path="/guard"
        element={
          <RoleGate role="guard">
            <GateMonitorPage />
          </RoleGate>
        }
      />
    </Routes>
  )
}
