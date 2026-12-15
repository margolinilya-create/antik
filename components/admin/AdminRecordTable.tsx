import type { ReactNode } from "react";

type Column<T> = {
  title: string;
  render: (row: T) => ReactNode;
};

type Props<T> = {
  label: string;
  rows: readonly T[];
  rowAttributes: (row: T) => Record<`data-${string}`, string>;
  columns: Column<T>[];
  actions?: (row: T) => ReactNode;
  empty: string;
};

// Один набор данных и заголовков для обеих ширин. Явные роли сохраняют
// структуру таблицы в браузерах, когда на узком экране меняется display.
export function AdminRecordTable<T extends { id: string }>({
  label, rows, rowAttributes, columns, actions, empty,
}: Props<T>) {
  return (
    <div className="admin-records">
      <table aria-label={label} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map(({ title }) => (
              <th scope="col" role="columnheader" key={title}>{title}</th>
            ))}
            {actions && <th scope="col" role="columnheader"><span className="sr-only">Действия</span></th>}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr key={row.id} role="row" {...rowAttributes(row)}>
              {columns.map(({ title, render }, index) => (
                <td role="cell" key={title}>
                  {index > 0 && <span className="admin-cell-label" aria-hidden="true">{title}</span>}
                  <div>{render(row)}</div>
                </td>
              ))}
              {actions && <td role="cell" className="admin-cell-actions">{actions(row)}</td>}
            </tr>
          ))}
          {!rows.length && (
            <tr role="row">
              <td role="cell" colSpan={columns.length + Number(!!actions)}>{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
