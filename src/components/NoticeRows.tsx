import React, { useCallback, useState } from 'react';
import { Badge, Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { Notification } from '../types';
import { NoticeGroup, noticeText } from '../utils/notices';

/** The title and the text of a message in the language of the person. What somebody wrote is never changed. */
export function useNoticeText() {
  const { lang, t } = useLang();
  return useCallback((n: Notification) => (n.senderName ? { title: n.title, message: n.message }
    : { title: noticeText(n.title, lang, t), message: noticeText(n.message, lang, t) }), [lang, t]);
}

/** How many messages stand behind one line; nothing for a single one. */
export const GroupCount: React.FC<{ group: NoticeGroup }> = ({ group }) =>
  group.all.length > 1 ? <Badge bg="secondary" pill className="ms-1">{group.all.length}</Badge> : null;

/** The texts of a group below each other, the first three until all are asked for. */
export const NoticeTexts: React.FC<{ group: NoticeGroup }> = ({ group }) => {
  const { t } = useLang();
  const text = useNoticeText();
  const [all, setAll] = useState(false);
  const shown = all ? group.all : group.all.slice(0, 3);
  return (
    <>
      {shown.map((n) => <div key={n.id} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{text(n).message}</div>)}
      {shown.length < group.all.length && <Button size="sm" variant="link" className="p-0 d-block" onClick={() => setAll(true)}>{t('and {count} more', { count: group.all.length - shown.length })}</Button>}
    </>
  );
};
