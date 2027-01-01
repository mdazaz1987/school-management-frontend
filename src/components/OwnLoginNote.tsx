import React from 'react';
import { Alert } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

/** For a parent whose child has a login of its own. */
export const OwnLoginNote: React.FC = () => {
  const { t } = useLang();
  return <Alert variant="info" className="py-2">{t('Your child has a login of their own and hands in the work there. Here you can look at it.')}</Alert>;
};
