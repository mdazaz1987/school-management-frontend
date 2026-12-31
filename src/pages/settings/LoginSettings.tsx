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
import { LoginPerson, NewStudentLogin, studentLoginService } from '../../services/studentLoginService';
import { School, SchoolRules, StudentLoginRule } from '../../types';
import { saveBlob } from '../../utils/format';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

const CHOICES: { value: StudentLoginRule; label: string; hint: string }[] = [
  { value: 'SHARED', label: 'One login for parent and student', hint: 'The login of the parent does everything: fees, leave and messages, and also homework and quizzes.' },
  { value: 'CLASSES', label: 'Students of some classes have their own login', hint: 'In these classes the student hands in homework and takes quizzes, and the parent looks on. All others share one login.' },
  { value: 'ALL', label: 'Every student has their own login', hint: 'The student hands in homework and takes quizzes, and the parent looks on.' },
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
              <CheckList id="loginClass" label="Classes with their own login" options={rules.classNames.map((c) => ({ value: c, label: c }))} selected={classes} onChange={setClasses} />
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
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<NewStudentLogin[]>([]);
  const [taken, setTaken] = useState(true);
  const [total, setTotal] = useState(0);

  const run = async (work: () => Promise<any>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      reload();
    }
  };
  const open = () => run(async () => {
    const before = taken ? [] : made;
    if (taken) setMade([]);
    setTotal(before.length + (data?.toOpen || 0));
    for (let left = 1; left > 0;) {
      const result = await studentLoginService.open();
      left = result.left;
      setTaken(false);
      setMade((all) => [...all, ...result.logins]);
    }
  });
  const download = () => run(async () => {
    saveBlob(await importService.table([
      [t('Name'), t('Class'), t('Admission number'), t('Password'), t('Sign-in page')],
      ...made.map((l) => [l.name, l.className || '', l.admissionNumber || l.email || '', l.password || '', loginUrl(school)]),
    ]), 'student-logins.xlsx');
    setTaken(true);
  });

  if (loading && !data) return <Loading />;
  const opening = busy && made.length > 0 && made.length < total;
  const fine = data && !data.toClose && !data.noParent.length && !data.nobody.length && !data.toOpen && !made.length;
  return (
    <Section title="Logins there are now">
      {error && <Alert variant="danger">{error}</Alert>}
      {fine && <p className="mb-0 text-success"><i className="bi bi-check-circle me-2"></i>{t('All logins fit this setting.')}</p>}
      {!!data?.toClose && (
        <Alert variant="info">
          <p>{t('{count} students still have a login of their own. It goes on working until you close it here. Tell the parents first.', { count: data.toClose })}</p>
          <Button disabled={busy} onClick={() => setClosing(true)}>{t('Close {count} student logins', { count: data.toClose })}</Button>
        </Alert>
      )}
      {!!data?.noParent.length && (
        <Alert variant="warning">
          {t('These students keep their own login, because none of their parents can sign in yet. Open the student and add a login for a parent.')}
          <People people={data.noParent} />
        </Alert>
      )}
      {!!data?.nobody.length && (
        <Alert variant="danger">
          {t('Nobody can sign in for these students. Open the student and add a login for a parent.')}
          <People people={data.nobody} />
        </Alert>
      )}
      {!!data?.toOpen && !opening && (
        <Alert variant="info">
          <p>{t('{count} students should have their own login and have none yet. Until then their parents do everything.', { count: data.toOpen })}</p>
          <Button disabled={busy} onClick={open}>{t('Make {count} student logins', { count: data.toOpen })}</Button>
        </Alert>
      )}
      {opening && (
        <>
          <p>{t('Adding. Please keep this page open.')}</p>
          <ProgressBar animated now={made.length} max={total} label={`${made.length} / ${total}`} style={{ height: 24 }} />
        </>
      )}
      {!opening && made.length > 0 && (
        <Alert variant={taken ? 'success' : 'warning'} className="mb-0">
          <p>{t('Download the new logins now. The passwords cannot be shown again. Each person chooses their own password when they first sign in.')}</p>
          <Button variant={taken ? 'outline-success' : 'primary'} disabled={busy} onClick={download}><i className="bi bi-key me-2"></i>{t('Download {count} logins', { count: made.length })}</Button>
        </Alert>
      )}
      <ConfirmDialog
        show={closing}
        variant="primary"
        title={t('Close {count} student logins?', { count: data?.toClose || 0 })}
        confirm={t('Close the logins')}
        onHide={() => setClosing(false)}
        onConfirm={() => { setClosing(false); run(studentLoginService.close); }}
      >
        {t('These students then use the login of their parent. Their homework, marks and quizzes all stay. You can open a login again on the page of the student.')}
      </ConfirmDialog>
    </Section>
  );
};
