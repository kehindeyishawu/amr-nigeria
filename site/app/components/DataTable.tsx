import type { ReactNode } from "react";

/** A plain table: first column is the row's heading, the rest are numbers. */
export function DataTable(props: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <caption className="pb-2 text-left text-muted">{props.caption}</caption>
      <thead>
        <tr className="border-b border-line">
          {props.head.map((h) => (
            <th key={h} scope="col" className="py-2 pr-4 align-bottom font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {props.rows.map((cells, i) => (
          <tr key={i} className="border-b border-line">
            {cells.map((cell, j) =>
              j === 0 ? (
                <th key={j} scope="row" className="py-2 pr-4 font-normal">
                  {cell}
                </th>
              ) : (
                <td key={j} className="py-2 pr-4 whitespace-nowrap tabular-nums">
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
