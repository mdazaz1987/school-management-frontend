import React from 'react';
import { Button, Card, Col, Row, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { AttendanceMonth, AttendanceSummary } from '../services/attendanceService';
import { formatMonth, formatPercent, parseDate } from '../utils/format';

const TICKS = [100, 75, 50, 25, 0];
const counts = (x: AttendanceMonth | AttendanceSummary) => [x.totalDays, x.presentDays, x.absentDays, x.excusedDays, x.lateDays, x.halfDays];

interface AttendanceMonthsProps {
  months: string[];
  summary: AttendanceSummary;
  min?: number;
  today: string;
  onMonth: (month: string) => void;
}

/** The months of the academic year, as bars and as a table. */
export const AttendanceMonths: React.FC<AttendanceMonthsProps> = ({ months, summary, min, today, onMonth }) => {
  const { t } = useLang();
  const of = (month: string) => summary.months?.find((s) => s.month === month);
  const isLow = (percent?: number | null) => percent != null && min != null && percent < min;
  const shown = months.filter((m) => m <= today.slice(0, 7));

  return (
    <Row className="g-3 mb-4">
      <Col xl={5}>
        <Card className="border-0 shadow-sm h-100">
          <Card.Body>
            <h5>{t('Attendance by month')}</h5>
            <div className="month-chart" aria-hidden>
              <div className="month-plot">
                {TICKS.map((v) => <div key={v} className="month-line" style={{ bottom: `${v}%` }}><span>{v}%</span></div>)}
                <div className="month-bars">
                  {shown.map((month) => {
                    const percent = of(month)?.attendancePercentage;
                    return (
                      <div key={month} className="month-slot" title={`${formatMonth(month)}: ${formatPercent(percent, t('No attendance'))}`} onClick={() => onMonth(month)}>
                        {percent != null && (
                          <div className={`month-bar${isLow(percent) ? ' month-low' : ''}`} style={{ height: `${percent}%` }}>
                            {isLow(percent) && <span>{Math.round(percent)}%</span>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {min != null && <div className="month-min" style={{ bottom: `${min}%` }}></div>}
              </div>
              <div className="month-names">
                {shown.map((month) => <span key={month}>{parseDate(`${month}-01`)?.toLocaleDateString(undefined, { month: 'short' })}</span>)}
              </div>
            </div>
            {min != null && <p className="small text-muted mb-0 mt-3">{t('The dashed line is the {min} the school asks for.', { min: formatPercent(min) })}</p>}
          </Card.Body>
        </Card>
      </Col>
      <Col xl={7}>
        <Card className="border-0 shadow-sm h-100">
          <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="mb-0">{t('Month by month')}</h5>
            <span className="small text-muted">{t('Tap a month to see its days')}</span>
          </Card.Header>
          <Table responsive hover size="sm" className="mb-0 align-middle">
            <thead>
              <tr>
                <th>{t('Month')}</th>
                <th className="text-end">%</th>
                {['School days', 'Present', 'Absent', 'Leave', 'Late', 'Half Day'].map((x) => <th key={x} className="text-end">{t(x)}</th>)}
              </tr>
            </thead>
            <tbody>
              {months.map((month) => {
                const x = of(month);
                return (
                  <tr key={month}>
                    <td><Button variant="link" className="p-0 text-nowrap" disabled={month > today.slice(0, 7)} onClick={() => onMonth(month)}>{formatMonth(month)}</Button></td>
                    {x ? (
                      <>
                        <td className={`text-end fw-bold${isLow(x.attendancePercentage) ? ' text-danger' : ''}`}>{formatPercent(x.attendancePercentage)}</td>
                        {counts(x).map((n, i) => <td key={i} className="text-end">{n}</td>)}
                      </>
                    ) : <td colSpan={7} className="text-muted ps-4">{t(month > today.slice(0, 7) ? 'Upcoming' : 'No attendance')}</td>}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="fw-bold">
                <td>{t('Total')}</td>
                <td className="text-end">{summary.months?.length ? formatPercent(summary.attendancePercentage) : '-'}</td>
                {counts(summary).map((n, i) => <td key={i} className="text-end">{n}</td>)}
              </tr>
            </tfoot>
          </Table>
        </Card>
      </Col>
    </Row>
  );
};
