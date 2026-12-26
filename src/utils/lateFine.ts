import { LateFine } from '../types';
import { addDays } from './format';

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** The rule in one sentence, for the settings and for the parents. */
export function ruleText(t: Translate, money: (amount?: number | null) => string, rule: LateFine): string {
  const amount = money(rule.amount);
  const days = rule.graceDays || 0;
  const text = t(
    { DAY: days ? 'The first {days} days after the due date are free, then {amount} is added for every day.' : 'After the due date, {amount} is added for every day.',
      MONTH: days ? 'The first {days} days after the due date are free, then {amount} is added for every month.' : 'After the due date, {amount} is added for every month.',
      ONCE: days ? 'The first {days} days after the due date are free, then {amount} is added once.' : 'After the due date, {amount} is added once.' }[rule.per],
    { days, amount },
  );
  return rule.maximum && rule.per !== 'ONCE' ? `${text} ${t('At most {amount}.', { amount: money(rule.maximum) })}` : text;
}

/** A part paid ten days after the last day without a fine. The server decides on the real ones. */
export function exampleFine(rule: LateFine): { due: string; paid: string; fine: number } | null {
  if (!rule.amount || !rule.startsOn) return null;
  const fine = rule.amount * (rule.per === 'DAY' ? 10 : 1);
  return {
    due: rule.startsOn,
    paid: addDays(rule.startsOn, (rule.graceDays || 0) + 10),
    fine: rule.maximum && rule.per !== 'ONCE' ? Math.min(fine, rule.maximum) : fine,
  };
}
