import React from 'react';
import { Alert, Card } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { Attachments } from '../components/Attachments';
import { ChildPage } from '../components/ChildPage';
import { OwnPage } from '../components/OwnPage';
import { Empty, Loading } from '../components/Page';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { studentService } from '../services/studentService';
import { formatDate } from '../utils/format';

const Materials: React.FC<{ studentId: string }> = ({ studentId }) => {
  const { t } = useLang();
  const { data, loading, error } = useLoad(async () => (await studentService.getAssignments(studentId))
    .filter((a) => a.type === 'PRESENTATION')
    .sort((a, b) => (b.assignedDate || '').localeCompare(a.assignedDate || '')), [studentId]);

  if (loading) return <Loading />;
  if (error) return <Alert variant="danger">{error}</Alert>;
  return (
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
  );
};

export const StudentStudyMaterials: React.FC = () => <OwnPage title="nav.study_materials">{(me) => <Materials studentId={me.id} />}</OwnPage>;

export const ParentStudyMaterials: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.study_materials')}>{(child) => <Materials studentId={child.id} />}</ChildPage>;
};
