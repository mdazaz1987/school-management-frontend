import React, { useState } from 'react';
import { Alert, Button, Form, ProgressBar } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CheckList, Section } from '../../components/Fields';
import { loginUrl } from '../../components/LoginLink';
import { Loading } from '../../components/Page';
import { useLang } from '../../contexts/LangContext';
import { useLoad } from '../../hooks/useLoad';
import { errorText } from '../../services/api';
import { importService } from '../../services/importService';
import { LoginPerson, MadeLogins, NewLogin, studentLoginService } from '../../services/studentLoginService';
import { School, SchoolRules, StudentLoginRule } from '../../types';
import { saveBlob } from '../../utils/format';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

const CHOICES: { value: StudentLoginRule; label: string; hint: string }[] = [
  { value: 'SHARED', label: 'One login for parent and student', hint: 'Each student has a login, and the parents use it too. It opens everything: homework, results, fees, leave and messages. Parents have no login of their own.' },
  { value: 'CLASSES', label: 'Separate logins in some classes', hint: 'In these classes student and parent each have a login with their own pages. In all others they use the login of the student.' },
  { value: 'ALL', label: 'Separate logins in all classes', hint: 'Student and parent each have a login with their own pages.' },
];

/** Whether parent and student share one login, and what is left to do for the logins there are. */
export const LoginSettings: React.FC<{ school: School; rules: SchoolRules; save: (part: Partial<School>) => Promise<void> }> = ({ school, rules, save }) => {
  const { t } = useLang();
  const saver = useSaver();
  const [choice, setChoice] = useState<StudentLoginRule>(rules.studentLogins || 'SHARED');
  const [classes, setClasses] = useState<string[]>(rules.studentLoginClasses || []);
  const [saved, setSaved] = useState(0);
  const changed = choice !== (rules.studentLogins || 'SHARED') || (choice === 'CLASSES' && [...classes].sort().join('\n') !== [...(rules.studentLoginClasses || [])].sort().join('\n'));
  return (
    <>
      <Form onSubmit={(e) => {
        e.preventDefault();
        saver.run(async () => {
          await save({ configuration: { studentLogins: choice, studentLoginClasses: classes } });
          setSaved((n) => n + 1);
        });
      }}>
        <Section title="Logins of parents and students" hint="Saving this neither closes a login nor makes one. What is left to do is shown below.">
          {CHOICES.map((c) => (
            <Form.Check
              key={c.value}
              id={`studentLogins-${c.value}`}
              name="studentLogins"
              type="radio"
              className="mb-3"
              checked={choice === c.value}
              onChange={() => setChoice(c.value)}
              label={<>{t(c.label)}<div className="small text-muted">{t(c.hint)}</div></>}
            />
          ))}
          {choice === 'CLASSES' && (
            <div style={{ maxWidth: 420 }}>
              <CheckList id="loginClass" label="Classes with separate logins" options={rules.classNames.map((c) => ({ value: c, label: c }))} selected={classes} onChange={setClasses} />
            </div>
          )}
        </Section>
        <SaveBar saver={saver} />
      </Form>
      {!changed && <LoginsToDo key={saved} school={school} />}
    </>
  );
};

const People: React.FC<{ people: LoginPerson[] }> = ({ people }) => (
  <ul className="mb-0 mt-2" style={{ maxHeight: 200, overflowY: 'auto' }}>
    {people.map((p) => <li key={p.id}><Link to={`/students/${p.id}`}>{p.name}</Link>{p.className && ` (${p.className})`}</li>)}
  </ul>
);

/** The logins that do not yet fit the setting. Nothing changes before a button is pressed. */
const LoginsToDo: React.FC<{ school: School }> = ({ school }) => {
  const { t } = useLang();
  const { data, loading, error, setError, reload } = useLoad(() => studentLoginService.overview(), []);
  const [asking, setAsking] = useState<'start' | 'close' | null>(null);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<NewLogin[]>([]);
  const [taken, setTaken] = useState(true);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const run = async (work: () => Promise<any>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setProgress(null);
      reload();
    }
  };
  const inParts = async (total: number, part: () => Promise<MadeLogins>, each?: (logins: NewLogin[]) => void) => {
    setProgress({ done: 0, total });
    for (let left = 1; left > 0;) {
      const result = await part();
      left = result.left;
      each?.(result.logins);
      setProgress({ done: total - Math.min(left, total), total });
    }
  };
  const start = () => run(() => inParts(data!.toStart, studentLoginService.start));
  const makeParents = () => run(() => {
    if (taken) setMade([]);
    return inParts(data!.noParent.length, studentLoginService.makeParents, (logins) => {
      if (logins.length) setTaken(false);
      setMade((all) => [...all, ...logins]);
    });
  });
  const download = () => run(async () => {
    saveBlob(await importService.table([
      [t('Name'), t('Class'), t('Signs in with'), t('Password'), t('Sign-in page')],
      ...made.map((l) => [l.name, l.className || '', l.mobile || l.email || '', l.password || '', loginUrl(school)]),
    ]), 'parent-logins.xlsx');
    setTaken(true);
  });

  if (loading && !data) return <Loading />;
  const fine = data && !data.toStart && !data.parentsToClose && !data.parentsWaiting && !data.parentsToOpen && !data.noParent.length && !made.length;
  return (
    <Section title="Logins there are now">
      {error && <Alert variant="danger">{error}</Alert>}
      {fine && <p className="mb-0 text-success"><i className="bi bi-check-circle me-2"></i>{t('All logins fit this setting.')}</p>}
      {progress && (
        <>
          <p>{t('Please keep this page open.')}</p>
          <ProgressBar animated className="mb-3" now={progress.done} max={progress.total} label={`${progress.done} / ${progress.total}`} style={{ height: 24 }} />
        </>
      )}
      {!progress && !!data?.toStart && (
        <Alert variant="info">
          <p>{t('{count} students have never signed in. Here you can set their student ID (admission number) as their password.', { count: data.toStart })}</p>
          <Button disabled={busy} onClick={() => setAsking('start')}>{t('Set the student ID as the password of {count} students', { count: data.toStart })}</Button>
        </Alert>
      )}
      {!!data?.parentsToClose && (
        <Alert variant="warning">
          <p>{t('{count} parents still have a login of their own. It goes on working until you switch it off here. Tell the parents the student ID of each child first.', { count: data.parentsToClose })}</p>
          {data.neverUsed > 0 && <p>{t('{count} of them have a child whose login nobody has used yet.', { count: data.neverUsed })}</p>}
          <Button disabled={busy} onClick={() => setAsking('close')}>{t('Switch off {count} parent logins', { count: data.parentsToClose })}</Button>
        </Alert>
      )}
      {!!data?.parentsWaiting && <Alert variant="info">{t('{count} parent logins stay on, because a child of theirs cannot sign in yet.', { count: data.parentsWaiting })}</Alert>}
      {!!data?.parentsToOpen && (
        <Alert variant="info">
          <p>{t('{count} parent logins are switched off, but are needed again for separate logins. The old passwords go on working.', { count: data.parentsToOpen })}</p>
          <Button disabled={busy} onClick={() => run(studentLoginService.openParents)}>{t('Switch on {count} parent logins', { count: data.parentsToOpen })}</Button>
        </Alert>
      )}
      {!progress && !!data?.noParent.length && (
        <Alert variant="info">
          <p>{t('For these students no parent has a login yet. One is made from the mobile number or email of the parent. Where that is missing or belongs to someone with another name, open the student.')}</p>
          <Button disabled={busy} onClick={makeParents}>{t('Make the parent logins')}</Button>
          <People people={data.noParent} />
        </Alert>
      )}
      {!progress && made.length > 0 && (
        <Alert variant={taken ? 'success' : 'warning'} className="mb-0">
          <p>{t('Download the new logins now. The passwords cannot be shown again. Each person chooses their own password when they first sign in.')}</p>
          <Button variant={taken ? 'outline-success' : 'primary'} disabled={busy} onClick={download}><i className="bi bi-key me-2"></i>{t('Download {count} logins', { count: made.length })}</Button>
        </Alert>
      )}
      <ConfirmDialog
        show={asking === 'start'}
        variant="primary"
        title={t('Set the student ID as the password?')}
        confirm={t('Yes, do it')}
        onHide={() => setAsking(null)}
        onConfirm={() => { setAsking(null); start(); }}
      >
        {t('Only students who have never signed in are changed. A password they were given on paper stops working. Anyone who knows a student ID can then sign in, until the family chooses its own password.')}
      </ConfirmDialog>
      <ConfirmDialog
        show={asking === 'close'}
        variant="primary"
        title={t('Switch off {count} parent logins?', { count: data?.parentsToClose || 0 })}
        confirm={t('Switch them off')}
        onHide={() => setAsking(null)}
        onConfirm={() => { setAsking(null); run(studentLoginService.closeParents); }}
      >
        {t('These parents then sign in with the student ID of each child. Nothing is deleted. Teachers whose child is at the school keep their login.')}
      </ConfirmDialog>
    </Section>
  );
};
