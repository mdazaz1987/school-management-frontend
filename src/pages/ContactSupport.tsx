import React from 'react';
import { Alert } from 'react-bootstrap';
import { Facts, Section } from '../components/Fields';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';

/** How to reach the school. */
export const ContactSupport: React.FC = () => {
  const { t } = useLang();
  const { hasRole } = useAuth();
  const { school } = useSchool();
  const { phone, email, website } = school?.contactInfo || {};
  const a = school?.address;
  const address = a && [a.street, a.city, a.state, a.zipCode, a.country].filter(Boolean).join(', ');
  const site = website && (/^https?:\/\//i.test(website) ? website : `https://${website}`);

  return (
    <Page title={t('Contact the school')}>
      {!phone && !email && !website && !address && (
        <Alert variant="info">
          {t(hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN') ? 'Enter the phone number, e-mail and address in Settings, School profile.' : 'The school has not entered its phone number and address yet.')}
        </Alert>
      )}
      <Section title={school?.name || ''}>
        <Facts
          facts={[
            ['Phone', phone && <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>],
            ['Email', email && <a href={`mailto:${email}`}>{email}</a>],
            ['Website', site && <a href={site} target="_blank" rel="noopener noreferrer">{website}</a>],
            ['Address', address],
          ]}
        />
      </Section>
    </Page>
  );
};
