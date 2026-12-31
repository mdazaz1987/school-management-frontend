import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Col, Form, Row } from 'react-bootstrap';
import { ListTable } from '../../components/ListTable';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Section, useFields } from '../../components/Fields';
import { Empty, Loading } from '../../components/Page';
import { Pager } from '../../components/Pager';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LangContext';
import { useSchool } from '../../contexts/SchoolContext';
import { useLoad } from '../../hooks/useLoad';
import { AlertKind, AlertMessage, AlertSettings as Settings, alertService } from '../../services/alertService';
import { AlertLanguage, alertText } from '../../utils/alertTexts';
import { copyText } from '../../utils/copyText';
import { formatDateTime } from '../../utils/format';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

const KINDS: { kind: AlertKind; label: string; hint: string }[] = [
  { kind: 'ABSENCE', label: 'Absence', hint: 'Ten minutes after a child is marked absent today, so that a mistake can still be corrected.' },
  { kind: 'FEE', label: 'Fee to pay', hint: 'Three days before a fee is due, and 1, 7 and 30 days after it when it is still unpaid. All fees of a child come in one message.' },
  { kind: 'RESULT', label: 'Exam results', hint: 'Once for an exam, when the results of all its subjects are published. The marks are not in the message.' },
];

const STEPS = {
  WHATSAPP: [
    'Make a business account at business.facebook.com and have the school verified.',
    'At developers.facebook.com add WhatsApp, and register a phone number that is not used in the WhatsApp app.',
    'Copy the phone number ID, and make a permanent access token of a system user.',
    'In WhatsApp Manager add one template of the kind "Utility" for each alert, with the texts below, and wait for the approval.',
    'Add a way to pay in the Meta account.',
  ],
  SMS: [
    'Register the school as a "principal entity" on the DLT site of a phone company, such as Jio, Airtel, Vi or BSNL. This is the law for SMS in India.',
    'There, register a sender name of six letters and the texts below. The places ##var1## are written {#var#} on that site.',
    'Make an account at msg91.com, link it with the DLT registration and add the same texts there.',
    'Copy the auth key of MSG91. If its IP security is on, allow the address of the server of this app.',
  ],
};

const STATUS: Record<AlertMessage['status'], [string, string]> = {
  WAITING: ['Waiting', 'secondary'],
  SENDING: ['Being sent', 'secondary'],
  SENT: ['Sent', 'success'],
  FAILED: ['Not sent', 'danger'],
  DROPPED: ['Not needed any more', 'light'],
};

export const AlertSettings: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { school } = useSchool();
  const id = user?.schoolId || '';
  const saver = useSaver();
  const tester = useSaver();
  const { data, setData, loading, error } = useLoad(() => alertService.settings(id), [id]);
  const [form, setForm] = useState<Settings | null>(null);
  const [language, setLanguage] = useState<AlertLanguage>('en');
  const [optedOut, setOptedOut] = useState('');
  const [phone, setPhone] = useState('');
  const [testKind, setTestKind] = useState<AlertKind>('ABSENCE');
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    setForm(data);
    setOptedOut((data?.optedOut || []).join('\n'));
    if (data?.whatsappLanguage === 'hi') setLanguage('hi');
  }, [data]);
  const change = (part: Partial<Settings>) => setForm((f) => f && { ...f, ...part });
  const { input, select } = useFields(form || ({} as Settings), change);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading || !form) return <Loading />;

  const sms = form.channel === 'SMS';
  const templates = (sms ? form.smsTemplates : form.whatsappTemplates) || {};
  const setTemplate = (kind: AlertKind, name: string) =>
    change({ [sms ? 'smsTemplates' : 'whatsappTemplates']: { ...templates, [kind]: name } });
  const save = () => saver.run(async () => {
    setData(await alertService.save(id, { ...form, optedOut: optedOut.split(/[\n,]/).map((x) => x.trim()).filter(Boolean) }));
  });
  return (
    <>
      <Form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Section title="Alerts on the phone of parents" hint="Parents see everything in the app. With this the most important things also come as a WhatsApp message or SMS.">
          <Alert variant={form.enabled ? 'warning' : 'info'}>
            {t('Every message costs the school a little money, which the provider bills to the school. Only write to parents who agreed to it, for example on the admission form.')}
          </Alert>
          <Form.Check
            type="switch" id="alertsEnabled" className="mb-3 fw-bold" label={t('Send alerts')}
            checked={form.enabled} onChange={(e) => change({ enabled: e.target.checked })}
          />
          <Row>
            {select('channel', 'Send by', [{ value: 'WHATSAPP', label: 'WhatsApp' }, { value: 'SMS', label: 'SMS' }])}
            {select('recipients', 'Send to', [
              { value: 'ONE', label: 'One parent: father, else mother, else guardian' },
              { value: 'ALL', label: 'Every parent with a number' },
            ])}
          </Row>
        </Section>

        <Section title={sms ? 'Account at MSG91' : 'WhatsApp account at Meta'}>
          <details className="mb-3">
            <summary className="fw-bold">{t('What the school has to get first')}</summary>
            <ol className="mt-2 mb-0">{STEPS[form.channel].map((step) => <li key={step}>{t(step)}</li>)}</ol>
          </details>
          <Row>
            {sms ? input('smsAuthKey', 'Auth key', { type: 'password', autoComplete: 'new-password', hint: form.smsAuthKeySaved ? 'Leave empty to keep the saved one.' : undefined }) : (
              <>
                {input('whatsappPhoneNumberId', 'Phone number ID', { hint: 'A long number that Meta shows next to the phone number. It is not the phone number itself.' })}
                {input('whatsappToken', 'Access token', { type: 'password', autoComplete: 'new-password', hint: form.whatsappTokenSaved ? 'Leave empty to keep the saved one.' : undefined })}
              </>
            )}
          </Row>
        </Section>

        <Section
          title="What parents are told"
          hint="Have each text approved exactly like this, then enter the name or ID the provider gave it."
          actions={(
            <Form.Select
              size="sm" className="w-auto" aria-label={t('Language of the messages')} value={language}
              onChange={(e) => {
                setLanguage(e.target.value as AlertLanguage);
                change({ whatsappLanguage: e.target.value });
              }}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </Form.Select>
          )}
        >
          {KINDS.map(({ kind, label, hint }) => {
            const text = alertText(kind, form.channel, language, school?.name || '');
            const on = form.kinds.includes(kind);
            return (
              <div key={kind} className="border rounded p-3 mb-3">
                <Form.Check
                  id={`alert-${kind}`} className="fw-bold" label={t(label)} checked={on}
                  onChange={(e) => change({ kinds: e.target.checked ? [...form.kinds, kind] : form.kinds.filter((k) => k !== kind) })}
                />
                <small className="text-muted">{t(hint)}</small>
                {on && (
                  <>
                    <div className="d-flex gap-2 align-items-start bg-light rounded p-2 my-2">
                      <span className="flex-grow-1 text-break" lang={language}>{text}</span>
                      <Button size="sm" className="text-nowrap" variant="outline-secondary" onClick={async () => setCopied((await copyText(text)) ? text : '')}>{t(copied === text ? 'Copied' : 'Copy')}</Button>
                    </div>
                    <Form.Group controlId={`template-${kind}`}>
                      <Form.Label>{t(sms ? 'Template ID at MSG91' : 'Name of the approved template')}</Form.Label>
                      <Form.Control value={templates[kind] || ''} required={form.enabled} onChange={(e) => setTemplate(kind, e.target.value)} />
                    </Form.Group>
                  </>
                )}
              </div>
            );
          })}
        </Section>

        <Section title="Hours and limits">
          <Row>
            {input('sendFrom', 'Send from', { type: 'time', md: 3, required: true })}
            {input('sendUntil', 'Send until', { type: 'time', md: 3, required: true, hint: 'Later ones wait for the next morning.' })}
            {input('dailyLimit', 'Most messages a day', { type: 'number', md: 3, min: 1, required: true, hint: 'Against a surprise on the bill.' })}
            {input('countryCode', 'Country code', { md: 3, required: true, hint: 'For numbers saved without one. 91 is India.' })}
          </Row>
          <Form.Group controlId="optedOut">
            <Form.Label>{t('Numbers that get no messages')}</Form.Label>
            <Form.Control as="textarea" rows={2} value={optedOut} onChange={(e) => setOptedOut(e.target.value)} />
            <Form.Text className="text-muted">{t('One on each line, when a parent asks for it. Parents can also switch off each kind in their own settings.')}</Form.Text>
          </Form.Group>
        </Section>
        <SaveBar saver={saver} />
      </Form>

      <Section title="Try it" hint="Uses what was saved, also while the sending is off.">
        {tester.error && <Alert variant="danger">{tester.error}</Alert>}
        {tester.message && <Alert variant="success">{tester.message}</Alert>}
        <Form onSubmit={(e) => { e.preventDefault(); setAsking(true); }}>
          <Row className="g-2">
            <Col md={4}><Form.Control type="tel" required aria-label={t('Your mobile number')} placeholder={t('Your mobile number')} value={phone} onChange={(e) => setPhone(e.target.value)} /></Col>
            <Col md={4}>
              <Form.Select aria-label={t('What parents are told')} value={testKind} onChange={(e) => setTestKind(e.target.value as AlertKind)}>
                {KINDS.map((k) => <option key={k.kind} value={k.kind}>{t(k.label)}</option>)}
              </Form.Select>
            </Col>
            <Col><Button type="submit" variant="outline-primary" disabled={tester.busy}>{t('Send a test message')}</Button></Col>
          </Row>
        </Form>
      </Section>
      <ConfirmDialog
        show={asking} title={t('Send a test message')} confirm={t('Send a test message')} variant="primary" onHide={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          tester.run(() => alertService.test(id, phone, testKind), 'The provider took the message. It should arrive in a moment.');
        }}
      >
        {t('One real message goes to {phone}. It costs as much as any other.', { phone })}
      </ConfirmDialog>
      <SentAlerts schoolId={id} />
    </>
  );
};

const SentAlerts: React.FC<{ schoolId: string }> = ({ schoolId }) => {
  const { t } = useLang();
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useLoad(() => alertService.messages(schoolId, page), [schoolId, page]);
  return (
    <Section
      title="Messages to parents" hint={'"Sent" means that the provider took it. Whether it reached the phone is shown at the provider.'}
      actions={<Button size="sm" variant="outline-secondary" disabled={loading} onClick={reload}>{t('Refresh')}</Button>}
    >
      {error && <Alert variant="danger">{error}</Alert>}
      {!data && loading && <Loading />}
      {data && !data.messages.length && <Empty icon="bi-chat-dots">{t('No messages yet')}</Empty>}
      {data && data.messages.length > 0 && (
        <>
          <p>{t('Sent this month: {count}', { count: data.sentThisMonth })}</p>
          <ListTable>
            <thead><tr><th>{t('Date')}</th><th>{t('Student')}</th><th>{t('About')}</th><th>{t('Mobile number')}</th><th>{t('Status')}</th></tr></thead>
            <tbody>
              {data.messages.map((m) => {
                const [label, color] = STATUS[m.status];
                return (
                  <tr key={m.id}>
                    <td>{formatDateTime(m.sentAt || m.createdAt)}</td>
                    <td>{m.studentName || '-'}</td>
                    <td>{t(KINDS.find((k) => k.kind === m.kind)?.label || m.kind)}<div className="small text-muted">{m.values?.slice(1).join(', ')}</div></td>
                    <td>+{m.phone}</td>
                    <td>
                      <Badge bg={color} text={color === 'light' ? 'dark' : undefined}>{t(label)}</Badge>
                      {m.problem && <div className="small text-danger text-break">{t(m.problem)}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ListTable>
          <Pager page={page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </Section>
  );
};
