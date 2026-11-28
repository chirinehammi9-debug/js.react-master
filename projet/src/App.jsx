import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation
} from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext.jsx";
import AppShell from "./components/AppShell.jsx";
import Toast from "./components/Toast.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import StationDrawer from "./components/StationDrawer.jsx";
import StationFormModal from "./components/StationFormModal.jsx";
import ChargingWidget from "./components/ChargingWidget.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Stations from "./pages/Stations.jsx";
import MapPage from "./pages/MapPage.jsx";
import Favorites from "./pages/Favorites.jsx";
import Statistics from "./pages/Statistics.jsx";
import Sessions from "./pages/Sessions.jsx";
import Profile from "./pages/Profile.jsx";
import Users from "./pages/Users.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

function ProtectedLayout() {
  const { session } = useApp();
  const location = useLocation();

  if (!session) {
    return (
      <Navigate to="/connexion" replace state={{ from: `${location.pathname}${location.search}` }} />
    );
  }

  return <AppShell />;
}

function AdminOnly() {
  const { isAdmin } = useApp();
  return isAdmin ? <Users /> : <Navigate to="/" replace />;
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/connexion" element={<Login />} />

        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/bornes" element={<Stations />} />
          <Route path="/carte" element={<MapPage />} />
          <Route path="/favoris" element={<Favorites />} />
          <Route path="/statistiques" element={<Statistics />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/admin/utilisateurs" element={<AdminOnly />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>

      <StationDrawer />
      <StationFormModal />
      <ChargingWidget />
      <Toast />
      <ConfirmDialog />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
