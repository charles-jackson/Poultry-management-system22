import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import './Auth.css';

const Register = () => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('User'); // 'User' or 'Admin'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError(t('register.passwordMismatch'));
      return;
    }

    if (password.length < 6) {
      setError(t('register.passwordLength'));
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password, role);
      navigate('/');
    } catch (err) {
      const serverMsg = err.response?.data?.message;
      if (serverMsg) {
        setError(serverMsg);
      } else if (err.response?.status === 503) {
        setError(t('login.renderError'));
      } else if (err.code === 'ERR_NETWORK') {
        setError(t('login.networkError'));
      } else {
        setError(err.message || t('register.regFailed'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container d-flex align-items-center justify-content-center py-5">
      <div className="card auth-card shadow-lg border-0 p-4 p-md-5">
        <div className="text-center mb-3">
          <div className="auth-brand-logo mb-2">🐔</div>
          <h2 className="fw-extrabold text-success mb-1">{t('register.title')}</h2>
          <p className="text-muted fs-7">{t('register.subtitle')}</p>
        </div>

        {error && <div className="alert alert-danger fw-semibold shadow-sm py-2">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Role Selection */}
          <div className="mb-3">
            <label className="form-label fw-bold mb-2">{t('register.accountType')}</label>
            <div className="row g-2">
              <div className="col-6">
                <div
                  className={`role-select-box text-center ${role === 'User' ? 'selected' : ''}`}
                  onClick={() => setRole('User')}
                >
                  <div className="fs-3 mb-1">👨‍🌾</div>
                  <div className="fw-bold text-dark">{t('register.staffTab')}</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {t('register.staffScope')}
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div
                  className={`role-select-box text-center ${role === 'Admin' ? 'selected' : ''}`}
                  onClick={() => setRole('Admin')}
                >
                  <div className="fs-3 mb-1">👑</div>
                  <div className="fw-bold text-dark">{t('register.adminTab')}</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {t('register.adminScope')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold">{t('register.name')}</label>
            <input
              type="text"
              className="form-control form-control-lg rounded-3"
              required
              placeholder={t('register.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold">{t('register.email')}</label>
            <input
              type="email"
              className="form-control form-control-lg rounded-3"
              required
              placeholder={t('register.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="row g-3 mb-4">
            <div className="col-6">
              <label className="form-label fw-bold">{t('register.password')}</label>
              <input
                type="password"
                className="form-control form-control-lg rounded-3"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="col-6">
              <label className="form-label fw-bold">{t('register.confirmPassword')}</label>
              <input
                type="password"
                className="form-control form-control-lg rounded-3"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className={`btn btn-lg w-100 auth-submit-btn text-white ${
              role === 'Admin' ? 'auth-submit-btn-admin' : ''
            }`}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                {t('register.creating')}
              </>
            ) : role === 'Admin' ? (
              `👑 ${t('register.submitAdmin')}`
            ) : (
              `👨‍🌾 ${t('register.submitStaff')}`
            )}
          </button>
        </form>

        <div className="text-center mt-4 pt-3 border-top">
          <p className="text-muted mb-0">
            {t('register.haveAccount')}{' '}
            <Link to="/login" className="text-success fw-bold text-decoration-none">
              {t('register.login')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
