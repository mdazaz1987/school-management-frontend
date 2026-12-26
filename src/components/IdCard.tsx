import { QRCodeSVG } from 'qrcode.react';
import React from 'react';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { resolveUrl } from '../services/api';
import { Student } from '../types';
import { fullName } from '../utils/format';
import { Avatar } from './Avatar';

const Icon: React.FC<{ name: string }> = ({ name }) => <i className={`bi bi-${name} id-icon`} aria-hidden="true"></i>;

/** The curved band at the top of the front. */
const TopWave: React.FC = () => (
  <svg className="id-wave" viewBox="0 0 540 110" preserveAspectRatio="none" aria-hidden="true">
    <path className="id-accent" d="M0 0H540V34C430 -2 340 74 210 56C110 42 50 58 0 110Z" />
    <path className="id-main" d="M0 0H540V20C430 -14 340 60 210 42C110 28 50 44 0 94Z" />
  </svg>
);

/** The one at the bottom, with room for a line of text. */
const BottomWave: React.FC = () => (
  <svg className="id-wave id-wave-end" viewBox="0 0 540 140" preserveAspectRatio="none" aria-hidden="true">
    <path className="id-accent" d="M0 28C110 14 190 34 290 62C390 88 470 70 540 8V140H0Z" />
    <path className="id-main" d="M0 46C110 28 190 48 290 76C390 100 470 84 540 26V140H0Z" />
  </svg>
);

const Seal: React.FC<{ text: string }> = ({ text }) => (
  <svg className="id-seal" viewBox="0 0 100 100" aria-hidden="true">
    <circle className="id-accent-line" cx="50" cy="50" r="46" strokeWidth="5" strokeDasharray="4 2.5" />
    <circle className="id-accent-line" cx="50" cy="50" r="41" strokeWidth="1.5" />
    <circle className="id-accent-line" cx="50" cy="50" r="22" strokeWidth="1.5" />
    <path id="id-seal-path" d="M50 50m-28 0a28 28 0 1 1 56 0a28 28 0 1 1 -56 0" fill="none" />
    <text fontSize="10.5" fontWeight="700" className="id-main"><textPath href="#id-seal-path" textLength="170">{text}</textPath></text>
    <path className="id-accent" d="M50 37l3.8 8.4 9.2 1-6.9 6.2 2 9.1-8.1-4.7-8.1 4.7 2-9.1-6.9-6.2 9.2-1z" />
  </svg>
);

/** A long name gets smaller letters, so that it stays on the card. */
const fit = (text: string, size: number, letters: number) => `${Math.max(size * 0.55, Math.min(size, (size * letters) / Math.max(1, text.length)))}pt`;

/** Front and back of the ID card of a student. All words that belong to one school come from its Settings. */
export const IdCard: React.FC<{ student: Student }> = ({ student: s }) => {
  const { t } = useLang();
  const { school, rules } = useSchool();
  const p = s.parentInfo;
  const name = fullName(s);
  const schoolName = school?.name || '';
  const [parentLabel, parent, phone] = p?.fatherName ? ['Father', p.fatherName, p.fatherPhone]
    : p?.motherName ? ['Mother', p.motherName, p.motherPhone] : ['Guardian', p?.guardianName, p?.guardianPhone];
  const emergency = Array.from(new Set([p?.fatherPhone, p?.motherPhone, p?.guardianPhone, s.phone].filter(Boolean))).slice(0, 2).join(', ');
  const home = [s.address?.addressLine1, s.address?.addressLine2, s.address?.city, s.address?.state, s.address?.zipCode].filter(Boolean).join(', ');
  const a = school?.address;
  const contact = school?.contactInfo;
  const instructions = (rules?.idCardInstructions || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const facts: [string, string, string | undefined][] = [
    ['mortarboard-fill', 'Class and section', s.className], ['calendar3', 'Admission number', s.admissionNumber], ['person-vcard-fill', 'Academic year', rules?.academicYear],
  ];
  const back: [string, string, string | undefined][] = [
    ['house-fill', 'Address', home], ['telephone-fill', 'Emergency contact', emergency], ['droplet-fill', 'Blood group', s.bloodGroup],
  ];
  const line = ([icon, label, value]: [string, string, string | undefined]) => value && (
    <div key={label} className="id-line"><Icon name={icon} /><span className="id-label">{t(label)}</span><span>: {value}</span></div>
  );
  return (
    <div className="id-pair" data-bs-theme="light">
      <section className="paper id-card" aria-label={`${t('ID card')}: ${name}`}>
        <TopWave />
        <header>
          {school?.logo && <img src={resolveUrl(school.logo)} alt="" />}
          <div>
            <div className="id-school" style={{ fontSize: fit(schoolName, 11, school?.logo ? 20 : 34) }}>{schoolName}</div>
            {rules?.affiliation && <div className="id-affiliation"><span>{rules.affiliation}</span></div>}
            {rules?.motto && <div className="id-motto">{rules.motto}</div>}
          </div>
        </header>
        <div className="id-person">
          <div className="id-photo"><Avatar src={s.profilePicture} alt={name} size={70} /></div>
          <div className="id-facts">
            <div className="id-name" style={{ fontSize: fit(name, 7.5, 17) }}>{name}</div>
            {facts.map(([icon, label, value]) => (
              <div key={label} className="id-fact"><Icon name={icon} /><div><span className="id-label">{t(label)}</span><div>{value || '-'}</div></div></div>
            ))}
          </div>
        </div>
        {line(['person-fill', parentLabel, parent])}
        {line(['telephone-fill', 'Phone', phone || s.phone])}
        <div className="id-sign">
          <div>
            {rules?.principalSignatureUrl && <img src={resolveUrl(rules.principalSignatureUrl)} alt="" />}
            <div>{t('Principal')}</div>
          </div>
          <Seal text="STUDENT IDENTITY CARD •" />
        </div>
        <BottomWave />
        <footer>{rules?.idCardNote || t('This ID card is the property of {school}.', { school: schoolName })}</footer>
      </section>

      <section className="paper id-card id-back" aria-label={`${t('ID card')}: ${name}`}>
        <div className="id-arch"></div>
        <div className="id-title"><span>{t('Parent and school information')}</span></div>
        <div className="id-home">{back.map(line)}</div>
        <div className="id-check">
          <div className="id-qr">
            {/* Opens the student in the app, for staff who sign in; the code itself tells a stranger nothing */}
            <QRCodeSVG value={`${window.location.origin}/students/${s.id}`} level="M" marginSize={1} />
            <strong>{t('Scan to verify')}</strong>
          </div>
          {instructions.length > 0 && (
            <div className="id-instructions">
              <strong><i className="bi bi-shield-check" aria-hidden="true"></i> {t('Instructions')}</strong>
              <ul>{instructions.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
        </div>
        <div className="id-contact">
          <div>
            <strong>{schoolName}</strong>
            {a && <div><i className="bi bi-geo-alt-fill"></i> {[a.street, a.city, a.state, a.zipCode].filter(Boolean).join(', ')}</div>}
            {contact?.phone && <div><i className="bi bi-telephone-fill"></i> {contact.phone}</div>}
            {contact?.email && <div><i className="bi bi-envelope-fill"></i> {contact.email}</div>}
            {contact?.website && <div><i className="bi bi-globe"></i> {contact.website.replace(/^https?:\/\//, '')}</div>}
          </div>
          {school?.logo && <img src={resolveUrl(school.logo)} alt="" />}
        </div>
        <footer className="id-motto">{rules?.motto || schoolName}</footer>
      </section>
    </div>
  );
};
