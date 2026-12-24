import type { TableBlockData } from "../experienceContract";

export function TableBlock({ block }: { block: TableBlockData }) {
  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table aria-label={block.title} className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface">
          <tr>{block.columns.map((column, index) => <th key={index} scope="col" className="border-b border-line px-3 py-2 font-medium text-ink">{column}</th>)}</tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-line last:border-b-0">
              {row.map((cell, index) => <td key={index} className="px-3 py-2 align-top text-ink-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
