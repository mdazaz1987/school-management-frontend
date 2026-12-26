import React, { useState } from 'react';
import { Alert, Button, Form, InputGroup, Table } from 'react-bootstrap';
import { Section } from '../../components/Fields';
import { useLang } from '../../contexts/LangContext';
import { AdmissionPaper, Asked, School, SchoolRules } from '../../types';
import { STANDARD_PAPERS } from '../../utils/admissionPapers';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

const CHOICES: { value: Asked; label: string }[] = [
  { value: 'NO', label: 'Not asked' },
  { value: 'OPTIONAL', label: 'Optional' },
  { value: 'REQUIRED', label: 'Compulsory' },
];

/** Which IDs and documents of a student the school asks for at admission. */
export const AdmissionSettings: React.FC<{ rules: SchoolRules; save: (part: Partial<School>) => Promise<void> }> = ({ rules, save }) => {
  const { t } = useLang();
  const saver = useSaver();
  const [papers, setPapers] = useState<AdmissionPaper[]>(rules.admissionPapers || []);
  const [name, setName] = useState('');
  const change = (i: number, part: Partial<AdmissionPaper>) => setPapers((all) => all.map((p, n) => (n === i ? { ...p, ...part } : p)));
  const taken = [...papers.map((p) => p.name), 'Other'].some((x) => [x, t(x)].some((y) => y.toLowerCase() === name.trim().toLowerCase()));
  const add = () => {
    if (!name.trim() || taken) return;
    setPapers((all) => [...all, { name: name.trim(), number: 'OPTIONAL', copy: 'OPTIONAL' }]);
    setName('');
  };
  const choice = (i: number, part: 'number' | 'copy', label: string) => (
    <Form.Select
      style={{ minWidth: 130 }}
      className={papers[i][part] === 'REQUIRED' ? 'fw-bold' : undefined}
      aria-label={`${t(papers[i].name)}: ${t(label)}`}
      value={papers[i][part]}
      onChange={(e) => change(i, { [part]: e.target.value as Asked })}
    >
      {CHOICES.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
    </Form.Select>
  );
  const aadhaarNeeded = papers.some((p) => p.name === 'Aadhaar card' && (p.number === 'REQUIRED' || p.copy === 'REQUIRED'));
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      saver.run(() => save({ configuration: { admissionPapers: papers } }));
    }}>
      <Section title="IDs and documents at admission" hint="Choose what your school asks for. A new student cannot be saved without what is compulsory.">
        <Table responsive className="align-middle" style={{ maxWidth: 820 }}>
          <thead><tr><th>{t('ID or document')}</th><th>{t('Its number')}</th><th>{t('Scan or file')}</th><th></th></tr></thead>
          <tbody>
            {papers.map((p, i) => (
              <tr key={p.name}>
                <td>{t(p.name)}</td>
                <td>{choice(i, 'number', 'Its number')}</td>
                <td>{choice(i, 'copy', 'Scan or file')}</td>
                <td>
                  {!STANDARD_PAPERS.includes(p.name) && (
                    <Button variant="outline-danger" aria-label={`${t('Remove')} ${p.name}`} title={t('Remove')} onClick={() => setPapers((all) => all.filter((_, n) => n !== i))}><i className="bi bi-trash"></i></Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        {aadhaarNeeded && (
          <Alert variant="warning" className="py-2">{t('UIDAI has told schools not to refuse a child admission for not having Aadhaar. While it is compulsory here, such a child cannot be entered.')}</Alert>
        )}
        <Form.Group controlId="newPaper" style={{ maxWidth: 520 }}>
          <Form.Label>{t('Add another ID or document')}</Form.Label>
          <InputGroup>
            <Form.Control
              value={name}
              maxLength={100}
              placeholder={t('For example: Ration card')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            />
            <Button variant="outline-primary" disabled={!name.trim() || taken} onClick={add}>{t('Add')}</Button>
          </InputGroup>
          {taken && <Form.Text className="text-danger">{t('This is already in the list.')}</Form.Text>}
        </Form.Group>
        <ul className="small text-muted mt-3 mb-0 ps-3">
          <li>{t('The transfer certificate and the marksheet are needed only when a previous school is entered.')}</li>
          <li>{t('Students who are already in the app can still be edited. Their page shows what is missing.')}</li>
        </ul>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};
