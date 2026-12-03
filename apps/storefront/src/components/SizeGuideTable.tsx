import { sizeGuides, type SizeGuideKey } from "@/content/size-guide"

export function SizeGuideTable({ guide }: { guide: SizeGuideKey }) {
  const g = sizeGuides[guide]
  return (
    <section className="mb-5" aria-labelledby={`sg-${guide}`}>
      <h2 id={`sg-${guide}`} className="h3 mb-3">
        {g.title}
      </h2>
      <div className="table-responsive">
        <table className="size-table">
          <caption className="small-print">Body measurements in inches</caption>
          <thead>
            <tr>
              {g.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={i}>{cell}</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="small-print mt-3 ps-3">
        {g.howTo.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </section>
  )
}
