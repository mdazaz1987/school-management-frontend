import React, { useState } from 'react';
import { Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';

/** Only advice: nobody has to change the password, and who closes this does not see it again on this device. */
export const PasswordHint: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const key = `passwordHint-${user?.id}`;
  const [closed, setClosed] = useState(() => !!localStorage.getItem(key));
  if (!user?.passwordIsNumber || closed) return null;
  return (
    <Alert variant="info" dismissible closeLabel={t('Close')} onClose={() => { localStorage.setItem(key, '1'); setClosed(true); }}>
      {t('Your password is still your student ID, which others may know. You can choose your own whenever you like.')}{' '}
      <Link to="/settings?tab=security">{t('Change password')}</Link>
    </Alert>
  );
};
