import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import AdminLogin from './components/AdminLogin';
import AdminPage from './components/AdminPage';
import MenuPage from './components/MenuPage';

export default function App() {
  const [isAdmin, setIsAdmin] = useState(Boolean(sessionStorage.getItem('adminToken')));

  function login(token) {
    sessionStorage.setItem('adminToken', token);
    setIsAdmin(true);
  }

  function clearSession() {
    sessionStorage.removeItem('adminToken');
    setIsAdmin(false);
  }

  async function logout() {
    try {
      await api.logoutAdmin();
    } catch (error) {
      if (error.status !== 401) {
        window.alert('Сервер не підтвердив вихід. Сесія може залишатися активною до завершення строку дії.');
      }
    } finally {
      clearSession();
    }
  }

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    let timer;

    window.addEventListener('adminSessionExpired', clearSession);

    api.checkAdmin().then(({ expiresInMs }) => {
      if (active && expiresInMs > 0) timer = setTimeout(clearSession, expiresInMs);
    }).catch(() => {
      if (active) clearSession();
    });

    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('adminSessionExpired', clearSession);
    };
  }, [isAdmin]);

  return (
    <Routes>
      <Route path="/" element={<MenuPage />} />
      <Route path="/admin" element={isAdmin ? <AdminPage onLogout={logout} /> : <AdminLogin onLogin={login} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
