import React from 'react';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { facilityService } from '../services/facilityService';
import { Facts, Section } from './Fields';

/** The hostel or the transport of one student. Nothing for a school or a student without them. */
export const StudentFacilities: React.FC<{ studentId: string }> = ({ studentId }) => {
  const { rules } = useSchool();
  const used = !!rules && (rules.hostelEnabled || rules.transportEnabled);
  const { data } = useLoad(async () => (used ? facilityService.ofStudent(studentId) : null), [studentId, used]);
  if (!data || (!data.hostelId && !data.transportKm)) return null;
  return (
    <Section title={data.hostelId ? 'Hostel' : 'Transport'}>
      <Facts facts={data.hostelId ? [
        ['Hostel', data.hostelName], ['Room', data.room], ['Warden', data.wardenName],
        ['Phone of the warden', data.wardenPhone && <a href={`tel:${data.wardenPhone}`}>{data.wardenPhone}</a>],
        ['Rules of the hostel', data.rules && <span style={{ whiteSpace: 'pre-wrap' }}>{data.rules}</span>],
      ] : [
        ['Distance from the school (km)', data.transportKm], ['Where the student gets on', data.pickupPoint],
      ]} />
    </Section>
  );
};
