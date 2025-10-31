import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import './App.css';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import LoginPage from './components/Login';
import RegisterPage from './components/Register';
import CalendarPage from './components/Calendar';
import ApprovalPage from './components/Approval';

// Auth Context
export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isAuthenticated, setIsAuthenticated] = useState(!!token);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [clubId, setClubId] = useState(null);

  useEffect(() => {
    if (token) {
      // In a real app, you would validate the token with your backend
      // For now, we'll assume a valid token means authenticated
      setIsAuthenticated(true);
      // Decode token or fetch user details to set isSuperuser and clubId
      // This is a placeholder for actual token parsing/user fetching
      const storedUser = JSON.parse(localStorage.getItem('user'));
      if (storedUser) {
        setUser(storedUser.username);
        setIsSuperuser(storedUser.is_superuser);
        setClubId(storedUser.club_id);
      }
    } else {
      setIsAuthenticated(false);
      setUser(null);
      setIsSuperuser(false);
      setClubId(null);
    }
  }, [token]);

  const login = (userData, authToken) => {
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(authToken);
    setUser(userData.username);
    setIsAuthenticated(true);
    setIsSuperuser(userData.is_superuser);
    setClubId(userData.club_id);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
    setIsSuperuser(false);
    setClubId(null);
  };

  return (
    <AuthContext.Provider value={{ token, isAuthenticated, isSuperuser, clubId, login, logout, user }}>
      {children}
    </AuthContext.Provider>
  );
};

const PrivateRoute = ({ children, roles = [] }) => {
  const { isAuthenticated, isSuperuser } = useContext(AuthContext);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (roles.includes('superuser') && !isSuperuser) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <nav>
            <ul>
              <li>
                <Link to="/">Calendar</Link>
              </li>
              <li>
                <Link to="/login">Login</Link>
              </li>
              <li>
                <Link to="/register">Register</Link>
              </li>
              <li>
                <Link to="/approval">Approval (Superuser)</Link>
              </li>
            </ul>
          </nav>

          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <CalendarPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/approval"
              element={
                <PrivateRoute roles={['superuser']}>
                  <ApprovalPage />
                </PrivateRoute>
              }
            />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
