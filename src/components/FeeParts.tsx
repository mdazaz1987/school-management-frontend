import React from 'react';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { Fee } from '../types';
import { formatDate } from '../utils/format';

/** The parts of a fee that is paid in instalments, and what paying all at once saves. */
export const FeeParts: React.FC<{ fee: Fee }> = ({ fee }) => {
  const { t } = useLang();
  const { money } = useSchool();
  if (fee.status === 'WAIVED' || fee.balance <= 0 || fee.instalments.length < 2) return null;
  return (
    <div className="small text-muted" style={{ minWidth: 200 }}>
      {fee.instalments.map((p, i) => {
        const open = p.amount - p.paid;
        return (
          <div key={p.dueDate}>
            {t('Part {number}', { number: i + 1 })}: {money(p.amount)}, {open <= 0
              ? <span className="text-success">{t('Paid')}</span>
              : <>{formatDate(p.dueDate)}{p.paid > 0 && ` (${t('Still open')}: ${money(open)})`}</>}
          </div>
        );
      })}
      {fee.fullPaymentDiscount > 0 && (
        <div className="text-success">
          {t('All at once by {date}: {amount} ({saved} less)', { date: formatDate(fee.instalments[0].dueDate), amount: money(fee.balance - fee.fullPaymentDiscount), saved: money(fee.fullPaymentDiscount) })}
        </div>
      )}
    </div>
  );
};
