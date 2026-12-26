import { useState } from "react";
import { Download } from "lucide-react";
import { Heading, Empty, useSession } from "./shared";
import { ranking, metrics, units, formatMetric, exportReport } from "./reports";

export function Reports() {
  const { site, data, notify } = useSession();
  const [k, set] = useState(0);
  const rows = ranking(data, site.id, k);
  return (
    <>
      <Heading title="Reportes">
        <button
          className="primary"
          onClick={() =>
            exportReport(data, site.id, k).catch(() =>
              notify("No se pudo generar el PDF"),
            )
          }
        >
          <Download size={18} />
          Descargar PDF
        </button>
      </Heading>
      <div className="tabs mb-4">
        {["Ventas", "Ganancias", "Valoraciones", "Clientes"].map((s, i) => (
          <button key={s} aria-pressed={k === i} onClick={() => set(i)}>
            {s}
          </button>
        ))}
      </div>
      <section className="panel">
        <h2>Top 10 · {metrics[k]}</h2>
        <small className="mt-2 mb-4">{site.name} · Datos de prueba</small>
        {rows.length ? (
          <table className="table align-middle">
            <thead>
              <tr>
                <th>#</th>
                <th>{k === 3 ? "Cliente" : "Plato"}</th>
                <th className="text-end">{units[k]}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.name}>
                  <td>{i + 1}</td>
                  <td>
                    {r.name}
                    <div
                      style={{
                        height: 5,
                        borderRadius: 4,
                        marginBlock: 5,
                        background: "#399573",
                        width:
                          Math.max(
                            0,
                            (r.value / Math.max(1, rows[0].value)) * 100,
                          ) + "%",
                      }}
                    />
                  </td>
                  <td className="text-end">{formatMetric(r.value, k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Sin datos para este restaurante.</Empty>
        )}
      </section>
    </>
  );
}
