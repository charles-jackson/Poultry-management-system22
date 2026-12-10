import React from 'react';
import { useTranslation } from 'react-i18next';
import './Footer.css';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="poultry-footer mt-auto py-4">
      <div className="container text-center">
        <p className="mb-1 text-light fw-semibold">
          🐔 {t('footer.title')} &copy; {new Date().getFullYear()}
        </p>
        <small className="text-light-50">
          {t('footer.tagline')}
        </small>
      </div>
    </footer>
  );
};

export default Footer;
