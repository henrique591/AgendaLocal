import React, { useState } from 'react';
import './App.css';
import Calendario from './page/Calendario';
import AdminLogin from './page/AdminLogin';
import AdminDashboard from './page/AdminDashboard';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

import './page/components/Components-Calendario-css.css';

function App() {
  const [currentScreen, setCurrentScreen] = useState('calendario');

  const navigateTo = (screen) => {
    setCurrentScreen(screen);
  };

  return (
    <div>
      {currentScreen === 'calendario' && (
        <Calendario onLoginClick={() => navigateTo('login')} />
      )}
      {currentScreen === 'login' && (
        <AdminLogin 
          onLoginSuccess={() => navigateTo('dashboard')} 
          onBackToCalendar={() => navigateTo('calendario')} 
        />
      )}
      {currentScreen === 'dashboard' && (
        <AdminDashboard 
          onLogout={() => navigateTo('calendario')} 
        />
      )}
    </div>
  );
}

export default App;
