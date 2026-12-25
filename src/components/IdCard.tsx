import React from 'react';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { resolveUrl } from '../services/api';
import { Student } from '../types';
import { formatDate, fullName } from '../utils/format';
import { Avatar } from './Avatar';

export const IdCard: React.FC<{ student: Student }> = ({ student: s }) => {
  const { t } = useLang();
  const { school, rules } = useSchool();
  const p = s.parentInfo;
  const lines: [string, string | undefined][] = [
    ['Class', s.className], ['Admission number', s.admissionNumber], ['Date of birth', formatDate(s.dateOfBirth, '')], ['Blood group', s.bloodGroup],
    ['Parent', p?.fatherName || p?.motherName || p?.guardianName], ['Phone', p?.fatherPhone || p?.motherPhone || p?.guardianPhone || s.phone],
  ];
  return (
    <div className="paper id-card" data-bs-theme="light">
      <header className="d-flex align-items-center justify-content-center gap-1">
        {school?.logo && <img src={resolveUrl(school.logo)} alt="" height={22} />}
        <span>{school?.name}</span>
      </header>
      <div className="py-2"><Avatar src={s.profilePicture} alt={fullName(s)} size={76} /></div>
      <strong className="fs-6">{fullName(s)}</strong>
      <div className="px-2 mt-1 text-start">
        {lines.filter(([, v]) => v).map(([k, v]) => <div key={k}><span className="text-muted">{t(k)}:</span> {v}</div>)}
      </div>
      <footer>
        <strong>{rules?.academicYear}</strong>
        <div>{rules?.idCardNote || [school?.contactInfo?.phone, school?.address?.city].filter(Boolean).join(' • ')}</div>
      </footer>
    </div>
  );
};
