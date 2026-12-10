import React, { useContext } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { LANGUAGES } from '../i18n';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const currentLang = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];

  const handleLanguageChange = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-xl poultry-navbar sticky-top">
      <div className="container-fluid px-3 px-lg-4">
        <Link className="navbar-brand poultry-brand" to="/">
          <span className="brand-icon">🐔</span>
          <span className="brand-text">{t('brand')}</span>
        </Link>
        <button
          className="navbar-toggler custom-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#poultryNavbarContent"
          aria-controls="poultryNavbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="poultryNavbarContent">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 nav-links-container">
            {user && (
              <li className="nav-item">
                <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/">
                  {t('nav.home')}
                </NavLink>
              </li>
            )}

            {/* Admin Links */}
            {user && user.role === 'Admin' && (
              <>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/dashboard">
                    {t('nav.dashboard')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/employees">
                    {t('nav.employees')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/attendance">
                    📋 {t('nav.attendance')}
                  </NavLink>
                </li>
              </>
            )}

            {/* User / Staff Links */}
            {user && user.role === 'User' && (
              <>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/attendance">
                    📋 {t('nav.attendance')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/chickens">
                    {t('nav.chickens')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/feed">
                    {t('nav.feed')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/vaccination">
                    {t('nav.vaccination')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/eggs">
                    {t('nav.eggs')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/sales">
                    {t('nav.sales')}
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')} to="/expenses">
                    {t('nav.expenses')}
                  </NavLink>
                </li>
              </>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2 gap-xl-3 auth-section flex-wrap">
            {/* Multi-Language Switcher */}
            <div className="lang-switcher-wrapper" title={t('nav.language')}>
              <span className="lang-globe-icon" aria-hidden="true">🌐</span>
              <select
                className="lang-select"
                value={currentLang}
                onChange={handleLanguageChange}
                aria-label={t('nav.language')}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.nativeLabel} ({lang.label})
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <>
                <span className="user-badge">
                  {user.role === 'Admin' ? `👑 ${t('nav.admin')}` : `👨‍🌾 ${t('nav.staff')}`}: {user.name}
                </span>
                <button className="btn btn-logout-glow btn-sm fw-bold px-3 py-1" onClick={handleLogout}>
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light btn-sm fw-bold px-3">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn btn-register-glow btn-sm fw-bold px-3">
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
