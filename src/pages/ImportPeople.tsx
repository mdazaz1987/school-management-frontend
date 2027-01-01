import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Form, ProgressBar, Table } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Section } from '../components/Fields';
import { loginUrl } from '../components/LoginLink';
import { Page } from '../components/Page';
import { Pager } from '../components/Pager';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { AddedRow, CheckedFile, CheckedRow, ImportKind, ImportNote, importService, NewLogin } from '../services/importService';
import { readable, saveBlob } from '../utils/format';

/** Every new login takes the server a moment, so the rows go in small parts. */
const AT_ONCE = 10;
const SHOWN = 25;

const TEXTS = {
  students: { title: 'Add students from Excel', add: 'Add {count} students', added: '{count} students were added', list: 'Go to the students' },
  teachers: { title: 'Add teachers from Excel', add: 'Add {count} teachers', added: '{count} teachers were added', list: 'Go to the teachers' },
};

/** Adds all students or teachers of a school from one Excel file: first it is checked, then the correct rows are added. */
export const ImportPeople: React.FC<{ kind: ImportKind }> = ({ kind }) => {
  const { t } = useLang();
  const { school } = useSchool();
  const navigate = useNavigate();
  const texts = TEXTS[kind];

  const [file, setFile] = useState<File>();
  const [checked, setChecked] = useState<CheckedFile>();
  const [checking, setChecking] = useState(false);
  const [parentLogins, setParentLogins] = useState(true);
  const [sendEmails, setSendEmails] = useState(false);
  const [left, setLeft] = useState<number[]>([]); // rows still to add
  const [added, setAdded] = useState<AddedRow[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [taken, setTaken] = useState(false); // the logins were downloaded
  const picker = useRef<HTMLInputElement>(null);

  const say = (n: ImportNote) => t(n.text, Object.fromEntries(Object.entries(n.values).map(([k, v]) => [k, k === 'column' ? column(v) : k === 'choices' ? v.split(', ').map((x) => t(x)).join(', ') : v])));
  /** "Caste certificate: number" is made of the name of a paper that has a translation of its own. */
  const column = (name: string) => (name.endsWith(': number') ? t('{name}: number', { name: t(name.slice(0, -8)) }) : t(name));

  const ok = added.filter((r) => !r.problem);
  const failed = added.filter((r) => r.problem);
  const logins = ok.flatMap((r) => r.logins);
  const started = added.length > 0 || adding;
  const unsaved = adding || (logins.length > 0 && !taken);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const download = async (name: string, make: () => Promise<Blob>) => {
    setError('');
    try {
      saveBlob(await make(), `${name}.xlsx`);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    }
  };

  const choose = async (chosen?: File) => {
    if (picker.current) picker.current.value = ''; // so that the corrected file can be chosen under the same name
    if (!chosen) return;
    setChecked(undefined);
    setAdded([]);
    setTaken(false);
    setError('');
    setChecking(true);
    try {
      // A copy: the browser refuses to send a file again that was changed in Excel meanwhile
      const copy = new File([await chosen.arrayBuffer()], chosen.name, { type: chosen.type });
      const result = await importService.check(kind, copy);
      setFile(copy);
      setChecked(result);
      setLeft(result.order);
    } catch (e) {
      setFile(undefined);
      setError(errorText(e));
    } finally {
      setChecking(false);
    }
  };

  const add = async () => {
    if (!file) return;
    setAdding(true);
    setError('');
    let rest = left;
    try {
      while (rest.length) {
        const result = await importService.add(kind, file, rest.slice(0, AT_ONCE), { parentLogins, sendEmails });
        rest = rest.slice(AT_ONCE);
        setLeft(rest);
        setAdded((all) => [...all, ...result]);
        setTaken(false);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setAdding(false);
    }
  };

  const toCorrect = (rows: CheckedRow[]) => {
    const width = Math.max(checked!.headings.length, ...rows.map((r) => r.cells?.length || 0));
    const pad = (cells: string[]) => [...cells, ...Array(width - cells.length).fill('')];
    return [[...pad(checked!.headings), 'What to correct'], ...rows.map((r) => [...pad(r.cells || []), r.problems.map(say).join('\n')])];
  };

  const loginTable = (list: NewLogin[]) => {
    const students = kind === 'students';
    return [
      [t('Name'), t('Role'), ...(students ? [t('Class'), t('Admission number')] : []), t('Signs in with'), t('Password'), t('Sign-in page')],
      ...list.map((l) => [l.name, t(readable(l.role)), ...(students ? [l.group || '', l.admissionNumber || ''] : []), l.role !== 'PARENT' && l.admissionNumber ? l.admissionNumber : l.mobile || l.email || '', l.password || '', school ? loginUrl(school) : window.location.origin]),
    ];
  };

  const wrong = checked?.rows.filter((r) => r.problems.length) || [];
  const good = checked?.rows.filter((r) => !r.problems.length) || [];
  const notUsed = checked?.notUsed.filter((x) => x !== 'What to correct') || []; // the column this page adds itself
  const noLogin = good.filter((r) => r.hints.length);
  const total = checked?.order.length || 0;

  return (
    <Page
      title={t(texts.title)}
      actions={<Button variant="outline-secondary" disabled={adding} onClick={() => (unsaved && !window.confirm(t('The new passwords are not downloaded yet, and cannot be shown again. Leave the page?')) ? undefined : navigate(`/${kind}`))}>{t('Back')}</Button>}
      error={error}
      onCloseError={() => setError('')}
    >
      {!started && (
        <Section title="1. The Excel file">
          <p>{t('Download the empty file, fill in one row for each person, and choose it here. Your own Excel file works too when its first row names the columns.')}</p>
          <p className="text-muted">{t(kind === 'students'
            ? 'Only the name and the class are needed, and the numbers your school made compulsory. No fee is created for these students.'
            : 'Only the name and the email are needed; teachers sign in with their email.')}</p>
          <div className="d-flex flex-wrap gap-2">
            <Button variant="outline-primary" onClick={() => download(kind, () => importService.template(kind))}><i className="bi bi-download me-2"></i>{t('Download the empty file')}</Button>
            <Button disabled={checking} onClick={() => picker.current?.click()}><i className="bi bi-file-earmark-excel me-2"></i>{t(checking ? 'Checking...' : checked ? 'Choose another file' : 'Choose the filled file')}</Button>
            <input ref={picker} type="file" className="d-none" aria-label={t('Choose the filled file')} accept=".xlsx,.xls,.xlsm" onChange={(e) => choose(e.target.files?.[0])} />
          </div>
          {file && checked && <div className="mt-2 text-muted text-break">{file.name}</div>}
        </Section>
      )}

      {checked && !started && (
        <>
          <Section title="2. Check">
            <p className="mb-2">
              <span className="text-success me-4"><i className="bi bi-check-circle me-1"></i>{t('{count} rows are correct', { count: good.length })}</span>
              {wrong.length > 0 && <span className="text-danger"><i className="bi bi-exclamation-circle me-1"></i>{t('{count} rows need correcting', { count: wrong.length })}</span>}
            </p>
            {notUsed.length > 0 && <Alert variant="warning" className="py-2">{t('These columns are not used: {names}', { names: notUsed.join(', ') })}</Alert>}
            {wrong.length > 0 && (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 mb-2">
                  <h6 className="mb-0">{t('To correct')}</h6>
                  <Button size="sm" variant="outline-danger" onClick={() => download(`${kind}-to-correct`, () => importService.table(toCorrect(wrong)))}><i className="bi bi-download me-2"></i>{t('Download only these rows')}</Button>
                </div>
                <Rows key={`wrong-${file?.name}`} rows={wrong} headings={['Name', 'What to correct']} cells={(r) => [r.shown[0], <ul className="mb-0 ps-3">{r.problems.map((p, i) => <li key={i}>{say(p)}</li>)}</ul>]} />
                {good.length > 0 && <p className="small text-muted">{t('You can add the correct rows now, and these later from the downloaded file.')}</p>}
              </>
            )}
            {good.length > 0 && (
              <>
                <h6 className="mt-3">{t('Correct')}</h6>
                <Rows key={`good-${file?.name}`} rows={good} headings={checked.shown} cells={(r) => r.shown.map((x) => x || '-')} />
              </>
            )}
          </Section>
          {good.length > 0 && (
            <Section title="3. Add">
              {!!checked.logins && <Form.Check className="mb-2" id="parentLogins" type="switch" checked={parentLogins} onChange={(e) => setParentLogins(e.target.checked)} label={t('Also create a login for a parent ({count} rows have what is needed)', { count: checked.logins })} />}
              {noLogin.length > 0 && (parentLogins || !checked.logins) && (
                <Alert variant="warning" className="py-2">
                  {t('No parent login is made for {count} rows, so that nobody sees the child of someone else. Give each parent their own number, or write the name of the same parent in the same way:', { count: noLogin.length })}
                  <ul className="mb-0" style={{ maxHeight: 160, overflowY: 'auto' }}>{noLogin.map((r) => <li key={r.row}>{t('Row {row}', { row: r.row })}, {r.shown[0]}: {r.hints.map(say).join(', ')}</li>)}</ul>
                </Alert>
              )}
              <Form.Check className="mb-3" id="sendEmails" type="switch" checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} label={t('Send each new login by email too, where there is an address')} />
              <Button size="lg" onClick={add}>{t(texts.add, { count: total })}</Button>
            </Section>
          )}
        </>
      )}

      {started && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            {adding || left.length > 0 ? (
              <>
                <h5>{t(adding ? 'Adding. Please keep this page open.' : 'Not finished')}</h5>
                <ProgressBar animated={adding} now={added.length} max={total} label={`${added.length} / ${total}`} style={{ height: 24 }} />
                {!adding && <Button className="mt-3" onClick={add}>{t('Continue with the remaining {count}', { count: left.length })}</Button>}
              </>
            ) : <h5 className="text-success mb-0"><i className="bi bi-check-circle me-2"></i>{t(texts.added, { count: ok.length })}</h5>}
            {!adding && logins.length > 0 && (
              <Alert variant={taken ? 'success' : 'warning'} className="mt-3">
                <p>{t('Download the new logins now. The passwords cannot be shown again. Each person chooses their own password when they first sign in.')}</p>
                <Button variant={taken ? 'outline-success' : 'primary'} onClick={async () => { if (await download(`${kind}-logins`, () => importService.table(loginTable(logins)))) setTaken(true); }}>
                  <i className="bi bi-key me-2"></i>{t('Download {count} logins', { count: logins.length })}
                </Button>
              </Alert>
            )}
            {!adding && failed.length > 0 && (
              <Alert variant="danger" className="mt-3">
                <p>{t('{count} rows were not added:', { count: failed.length })}</p>
                <ul className="mb-0">{failed.map((r) => <li key={r.row}>{t('Row {row}', { row: r.row })}, {r.name}: {say(r.problem!)}</li>)}</ul>
              </Alert>
            )}
            {!adding && left.length === 0 && (
              <div className="d-flex flex-wrap gap-2 mt-3">
                {wrong.length > 0 && <Button variant="outline-danger" onClick={() => download(`${kind}-to-correct`, () => importService.table(toCorrect(wrong)))}>{t('Download the {count} rows to correct', { count: wrong.length })}</Button>}
                <Button variant="outline-primary" disabled={unsaved} onClick={() => navigate(`/${kind}`)}>{t(texts.list)}</Button>
                <Button variant="outline-secondary" disabled={unsaved} onClick={() => { setChecked(undefined); setFile(undefined); setAdded([]); }}>{t('Choose another file')}</Button>
              </div>
            )}
          </Card.Body>
        </Card>
      )}
    </Page>
  );
};

/** A table of rows of the file, in pages. */
const Rows: React.FC<{ rows: CheckedRow[]; headings: string[]; cells: (row: CheckedRow) => React.ReactNode[] }> = ({ rows, headings, cells }) => {
  const { t } = useLang();
  const [page, setPage] = useState(0);
  return (
    <div className="border rounded mb-3">
      <Table responsive size="sm" className="mb-0 align-middle">
        <thead><tr><th>{t('Row')}</th>{headings.map((h) => <th key={h}>{t(h)}</th>)}</tr></thead>
        <tbody>
          {rows.slice(page * SHOWN, (page + 1) * SHOWN).map((r) => (
            <tr key={r.row}><td className="text-muted">{r.row}</td>{cells(r).map((c, i) => <td key={i}>{c}</td>)}</tr>
          ))}
        </tbody>
      </Table>
      <Pager page={page} pages={Math.ceil(rows.length / SHOWN)} onChange={setPage} />
    </div>
  );
};
