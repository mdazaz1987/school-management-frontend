import React from 'react';
import { Card } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { Attachments } from '../components/Attachments';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { studentService } from '../services/studentService';
import { formatDate } from '../utils/format';

export const StudentStudyMaterials: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(async () => {
    const me = await studentService.getMe();
    return (await studentService.getAssignments(me.id))
      .filter((a) => a.type === 'PRESENTATION')
      .sort((a, b) => (b.assignedDate || '').localeCompare(a.assignedDate || ''));
  }, [user?.id]);

  return (
    <Page title={t('nav.study_materials')} error={error} loading={loading}>
      <Card className="border-0 shadow-sm">
        {!data?.length ? (
          <Empty icon="bi-book">{t('No study material yet')}</Empty>
        ) : (
          <ListTable>
            <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Shared on')}</th><th>{t('Files')}</th></tr></thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong>{m.title}</strong>
                    {m.description && <div className="small text-muted" style={{ whiteSpace: 'pre-wrap' }}>{m.description}</div>}
                  </td>
                  <td>{m.subject || '-'}</td>
                  <td>{formatDate(m.assignedDate)}</td>
                  <td><Attachments files={m.attachments} load={(name) => studentService.getAssignmentAttachmentBlob(m.id, name)} empty="-" /></td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
    </Page>
  );
};
