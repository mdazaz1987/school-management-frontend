import React, { useLayoutEffect, useRef } from 'react';
import { Table } from 'react-bootstrap';

/**
 * A list of records: a table on a wide screen, one card per record on a phone (the styles are under "Lists on a phone"
 * in index.css). The headings label the values there. In the header, `data-title` marks the column that becomes the
 * heading of the card (the first one if none does), `data-wide` one that needs the whole width, and `data-minor` one that
 * the card leaves out. `data-hide` on a cell leaves out that cell alone.
 */
export const ListTable: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const table = useRef<HTMLTableElement>(null);

  useLayoutEffect(() => {
    const element = table.current;
    if (!element) return;
    const heads = Array.from(element.tHead?.rows[0]?.cells || []);
    const marked = heads.findIndex((h) => h.dataset.title !== undefined);
    const picks = heads.findIndex((h) => !!h.querySelector('input'));
    const title = marked >= 0 ? marked : picks === 0 ? 1 : 0;
    // Shown as cards the parts of a table lose their meaning for screen readers, so it is given again
    element.setAttribute('role', 'table');
    heads.forEach((h) => h.setAttribute('role', 'columnheader'));
    Array.from(element.tBodies).forEach((body) => Array.from(body.rows).forEach((row) => {
      row.setAttribute('role', 'row');
      let column = 0;
      let badges = 0;
      Array.from(row.cells).forEach((cell) => {
        const head = heads[column];
        const label = head?.textContent?.trim() || '';
        const wide = cell.colSpan > 1 || head?.dataset.wide !== undefined;
        cell.setAttribute('role', 'cell');
        cell.dataset.label = label;
        const badge = cell.children.length === 1 && cell.children[0].classList.contains('badge') && picks < 0 && column !== title && ++badges === 1;
        cell.dataset.part = column === picks ? 'pick' : column === title ? 'title' : badge ? 'badge' : !label ? 'actions' : wide ? 'wide' : 'value';
        // Nothing is said by "-" where the values have no columns
        const nothing = cell.dataset.part === 'value' && cell.textContent?.trim() === '-';
        cell.classList.toggle('not-on-phone', nothing || head?.dataset.minor !== undefined || cell.dataset.hide !== undefined);
        column += cell.colSpan;
      });
    }));
  });

  return (
    <Table ref={table} responsive hover className={`list-table align-middle mb-0 ${className}`}>
      {children}
    </Table>
  );
};
