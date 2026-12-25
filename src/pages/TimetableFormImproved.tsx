import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row, Table } from 'react-bootstrap';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { DAYS } from '../components/TimetableGrid';
import { subjectsOf } from '../components/WorkPage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classroomService } from '../services/classroomService';
import { classService } from '../services/classService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { timetableService } from '../services/timetableService';
import { DayOfWeek, PeriodType, TimetableEntry } from '../types';
import { classLabel, fullName, readable, shortTime } from '../utils/format';

type Lesson = Omit<TimetableEntry, 'day' | 'period' | 'startTime' | 'endTime'>;
/** One line of the plan: a time, and what each day has then. */
interface Slot {
  startTime: string;
  endTime: string;
  lessons: Partial<Record<string, Lesson>>;
}

const TYPES: PeriodType[] = ['LECTURE', 'PRACTICAL', 'SPORTS', 'LIBRARY', 'ASSEMBLY', 'BREAK', 'LUNCH'];
const NEEDS_SUBJECT: PeriodType[] = ['LECTURE', 'PRACTICAL'];
const isBreak = (l?: Lesson) => !!l && ['BREAK', 'LUNCH'].includes(l.periodType);

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

function toSlots(entries: TimetableEntry[]): Slot[] {
  const slots = new Map<string, Slot>();
  entries.forEach(({ day, period, startTime, endTime, ...lesson }) => {
    const key = `${shortTime(startTime)}-${shortTime(endTime)}`;
    if (!slots.has(key)) slots.set(key, { startTime: shortTime(startTime), endTime: shortTime(endTime), lessons: {} });
    slots.get(key)!.lessons[day] = lesson;
  });
  return Array.from(slots.values()).sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function toEntries(slots: Slot[]): TimetableEntry[] {
  let number = 0;
  return [...slots]
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .flatMap((slot) => {
      const all = Object.entries(slot.lessons).filter(([, lesson]) => lesson) as [string, Lesson][];
      if (all.some(([, l]) => !isBreak(l))) number++;
      return all.map(([day, lesson]) => ({
        ...lesson,
        day: day as DayOfWeek,
        period: isBreak(lesson) ? readable(lesson.periodType) : `Period ${number}`,
        startTime: slot.startTime,
        endTime: slot.endTime,
      }));
    });
}

export const TimetableFormImproved: React.FC = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const [form, setForm] = useState({ classId: params.get('classId') || '', academicYear: '', term: '', section: undefined as string | undefined });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [length, setLength] = useState('45');
  const [cell, setCell] = useState<{ slot: number; day: string; lesson: Lesson } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));

  const { data, loading, error } = useLoad(async () => {
    const [classes, subjects, teachers, rooms, timetable] = await Promise.all([
      classService.getAllClasses(),
      subjectService.getAllSubjects(),
      teacherService.list(),
      classroomService.list(user?.schoolId || '').catch(() => []),
      id ? timetableService.getById(id) : null,
    ]);
    return { classes, subjects, teachers, rooms, timetable };
  }, [id, user?.schoolId]);

  useEffect(() => {
    if (!data?.timetable) return;
    const { classId, section, academicYear = '', term = '', entries } = data.timetable;
    setForm({ classId, section, academicYear, term });
    setSlots(toSlots(entries.map((e) => ({
      ...e,
      // Older timetables hold the login of the teacher here
      teacherId: data.teachers.find((x) => x.id === e.teacherId || (e.teacherId && x.userId === e.teacherId))?.id || e.teacherId,
    }))));
  }, [data]);

  const cls = data?.classes.find((c) => c.id === form.classId);
  useEffect(() => {
    if (!id) setForm((f) => ({ ...f, academicYear: cls?.academicYear || f.academicYear || rules?.academicYear || '' }));
  }, [id, cls, rules]);

  const weekend = rules?.weekendDays || [];
  const days = DAYS.filter((d) => !weekend.includes(d) || slots.some((s) => s.lessons[d]));
  const classSubjects = subjectsOf(cls, data?.subjects || []);

  const change = (index: number, part: Partial<Slot>) => setSlots((all) => all.map((s, i) => (i === index ? { ...s, ...part } : s)));
  const wholeRow = (index: number, periodType: PeriodType) =>
    change(index, { lessons: Object.fromEntries(days.map((d) => [d, { periodType }])) });
  const addSlot = () =>
    setSlots((all) => {
      const start = all.length ? all[all.length - 1].endTime : shortTime(rules?.workingStartTime) || '09:00';
      return [...all, { startTime: start, endTime: clock(Math.min(minutes(start) + (Number(length) || 45), 1439)), lessons: {} }];
    });
  /** Fills the working hours of the school with lessons of the same length. */
  const fillDay = () => {
    const size = Number(length);
    if (!size || size < 10 || !rules?.workingStartTime || !rules.workingEndTime) return;
    const end = minutes(rules.workingEndTime);
    const pause = rules.defaultBreakStartTime && rules.defaultBreakEndTime ? [minutes(rules.defaultBreakStartTime), minutes(rules.defaultBreakEndTime)] : null;
    const made: Slot[] = [];
    let now = minutes(rules.workingStartTime);
    while (now + size <= end) {
      if (pause && now < pause[1] && now + size > pause[0]) {
        made.push({ startTime: clock(pause[0]), endTime: clock(pause[1]), lessons: Object.fromEntries(days.map((d) => [d, { periodType: 'BREAK' as PeriodType }])) });
        now = pause[1];
      } else {
        made.push({ startTime: clock(now), endTime: clock(now + size), lessons: {} });
        now += size;
      }
    }
    setSlots(made);
  };

  const openCell = (slot: number, day: string) =>
    setCell({ slot, day, lesson: slots[slot].lessons[day] || { periodType: 'LECTURE', room: cls?.room || '' } });
  const setLesson = (part: Partial<Lesson>) => setCell((c) => c && { ...c, lesson: { ...c.lesson, ...part } });
  const keepCell = (allDays: boolean) => {
    if (!cell) return;
    const { slot, lesson } = cell;
    const { periodType, subjectId, subjectName, teacherId, teacherName, room } = lesson;
    const clean: Lesson = isBreak(lesson)
      ? { periodType }
      : { periodType, teacherId: teacherId || undefined, teacherName, room: room?.trim() || undefined, ...(NEEDS_SUBJECT.includes(periodType) ? { subjectId, subjectName } : {}) };
    change(slot, { lessons: { ...slots[slot].lessons, ...Object.fromEntries((allDays ? days : [cell.day]).map((d) => [d, clean])) } });
    setCell(null);
  };
  const clearCell = () => {
    if (!cell) return;
    change(cell.slot, { lessons: { ...slots[cell.slot].lessons, [cell.day]: undefined } });
    setCell(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const entries = toEntries(slots);
    if (!entries.some((x) => !['BREAK', 'LUNCH'].includes(x.periodType))) {
      setSaveError(t('Click a box in the plan to enter the first lesson.'));
      return;
    }
    if (slots.some((s) => s.startTime >= s.endTime)) {
      setSaveError(t('The end time must be after the start time.'));
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const payload = { schoolId: user?.schoolId || '', classId: form.classId, section: id ? form.section : cls?.section, academicYear: form.academicYear, term: form.term || undefined, entries };
      await (id ? timetableService.update(id, payload) : timetableService.create(payload));
      navigate('/timetable', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
      setSaving(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const lesson = cell?.lesson;
  const subjectOptions = lesson?.subjectId && !classSubjects.some((s) => s.id === lesson.subjectId)
    ? [...classSubjects, { id: lesson.subjectId, name: lesson.subjectName || lesson.subjectId }]
    : classSubjects;

  return (
    <Page
      title={t(id ? 'Edit timetable' : 'New timetable')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Class">
            <Row>
              {select('classId', 'Class', data.classes.map((c) => ({ value: c.id, label: classLabel(c) })), { required: true, disabled: !!id, empty: 'Choose a class' })}
              {input('academicYear', 'Academic year', { md: 3, required: true })}
              {input('term', 'Term', { md: 3 })}
            </Row>
            {cls && !cls.subjects?.length && <Alert variant="warning" className="mb-0">{t('This class has no subjects yet. Add them to the class first.')}</Alert>}
          </Section>
          <Section
            title="Plan"
            hint="Click a box to choose the subject, the teacher and the room."
            actions={
              <div className="d-flex align-items-center gap-2">
                <Form.Label htmlFor="length" className="mb-0 small">{t('Minutes per lesson')}</Form.Label>
                <Form.Control id="length" type="number" size="sm" min={10} max={240} style={{ width: 80 }} value={length} onChange={(e) => setLength(e.target.value)} />
                {!slots.length && rules?.workingStartTime && rules.workingEndTime && <Button size="sm" onClick={fillDay}>{t('Fill the school day')}</Button>}
                <Button size="sm" variant="outline-primary" onClick={addSlot}>{t('Add a line')}</Button>
              </div>
            }
          >
            {slots.length === 0 ? <p className="text-muted mb-0">{t('Add a line for each lesson of the day.')}</p> : (
              <Table responsive bordered className="mb-0 align-middle">
                <thead><tr><th>{t('Time')}</th>{days.map((d) => <th key={d} className="text-center">{t(readable(d))}</th>)}<th></th></tr></thead>
                <tbody>
                  {slots.map((slot, i) => (
                    <tr key={i}>
                      <td style={{ minWidth: 130 }}>
                        <Form.Control type="time" size="sm" required aria-label={t('Starts at')} value={slot.startTime} onChange={(e) => change(i, { startTime: e.target.value })} />
                        <Form.Control type="time" size="sm" required aria-label={t('Ends at')} className="mt-1" value={slot.endTime} onChange={(e) => change(i, { endTime: e.target.value })} />
                      </td>
                      {days.map((d) => {
                        const l = slot.lessons[d];
                        return (
                          <td key={d} className="p-1" style={{ minWidth: 110 }}>
                            <button type="button" className={`btn btn-sm w-100 ${l ? (isBreak(l) ? 'btn-light' : 'btn-outline-primary') : 'btn-outline-secondary border-0'}`} aria-label={`${t(readable(d))} ${slot.startTime}`} onClick={() => openCell(i, d)}>
                              {!l ? <i className="bi bi-plus"></i> : (
                                <>
                                  <span className="d-block fw-semibold">{(NEEDS_SUBJECT.includes(l.periodType) && l.subjectName) || t(readable(l.periodType))}</span>
                                  {l.teacherName && <span className="d-block small">{l.teacherName}</span>}
                                  {l.room && <span className="d-block small">{l.room}</span>}
                                </>
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td className="text-nowrap">
                        <Button size="sm" variant="outline-secondary" className="me-1" title={t('Break on all days')} aria-label={t('Break on all days')} onClick={() => wholeRow(i, 'BREAK')}><i className="bi bi-cup-hot"></i></Button>
                        <Button size="sm" variant="outline-danger" title={t('Remove')} aria-label={t('Remove')} onClick={() => setSlots((all) => all.filter((_, n) => n !== i))}><i className="bi bi-trash"></i></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Section>
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}

      <Modal show={!!cell} onHide={() => setCell(null)}>
        {cell && lesson && (
          <Form onSubmit={(e) => { e.preventDefault(); keepCell(false); }}>
            <Modal.Header closeButton><Modal.Title>{t(readable(cell.day))}, {slots[cell.slot]?.startTime} - {slots[cell.slot]?.endTime}</Modal.Title></Modal.Header>
            <Modal.Body>
              <Form.Group className="mb-3" controlId="cellType">
                <Form.Label>{t('Type')}</Form.Label>
                <Form.Select value={lesson.periodType} onChange={(e) => setLesson({ periodType: e.target.value as PeriodType })}>
                  {TYPES.map((x) => <option key={x} value={x}>{t(readable(x))}</option>)}
                </Form.Select>
              </Form.Group>
              {NEEDS_SUBJECT.includes(lesson.periodType) && (
                <Form.Group className="mb-3" controlId="cellSubject">
                  <Form.Label>{t('Subject')}</Form.Label>
                  <Form.Select required value={lesson.subjectId || ''} onChange={(e) => setLesson({ subjectId: e.target.value, subjectName: subjectOptions.find((s) => s.id === e.target.value)?.name })}>
                    <option value="">{t('Choose a subject')}</option>
                    {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Form.Select>
                </Form.Group>
              )}
              {!isBreak(lesson) && (
                <Row>
                  <Col md={7}>
                    <Form.Group controlId="cellTeacher">
                      <Form.Label>{t('Teacher')}</Form.Label>
                      <Form.Select value={lesson.teacherId || ''} onChange={(e) => setLesson({ teacherId: e.target.value, teacherName: fullName(data?.teachers.find((x) => x.id === e.target.value)) || undefined })}>
                        <option value="">{t('None')}</option>
                        {data?.teachers.filter((x) => x.isActive || x.id === lesson.teacherId).map((x) => <option key={x.id} value={x.id}>{fullName(x)}</option>)}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={5}>
                    <Form.Group controlId="cellRoom">
                      <Form.Label>{t('Room')}</Form.Label>
                      <Form.Control list="rooms" value={lesson.room || ''} onChange={(e) => setLesson({ room: e.target.value })} />
                      <datalist id="rooms">{data?.rooms.map((r) => <option key={r.id} value={r.name} />)}</datalist>
                    </Form.Group>
                  </Col>
                </Row>
              )}
            </Modal.Body>
            <Modal.Footer>
              {slots[cell.slot]?.lessons[cell.day] && <Button variant="outline-danger" className="me-auto" onClick={clearCell}>{t('Clear')}</Button>}
              <Button variant="outline-primary" disabled={NEEDS_SUBJECT.includes(lesson.periodType) && !lesson.subjectId} onClick={() => keepCell(true)}>{t('Same on all days')}</Button>
              <Button type="submit">{t('Done')}</Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </Page>
  );
};
