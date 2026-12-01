// Outros relatórios › 🔝 Top 20 por produto — digita o produto (nome ou código) e o mês e
// traz os 20 PDVs com mais volume (HL): código, nome, RN, dia de visita e volume.
// Dado: GET /api/relatorios/top-volume?q=&mes= (escopo do perfil; fonte vendas_cliente_produto).
import { useState } from "react";
import * as XLSX from "xlsx-js-style";
import api from "../../services/api";

const VERDE = "#7DBA3D";
const NOMES_MES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const rot = (ym) => `${NOMES_MES[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;
const meses = (() => {
  const d = new Date(); const out = [];
  for (let k = 0; k < 4; k++) { const x = new Date(d.getFullYear(), d.getMonth() - k, 1); out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); }
  return out;
})();
const hl = (v) => Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function TopVolume() {
  const [q, setQ] = useState("");
  const [mes, setMes] = useState(meses[0]);
  const [d, setD] = useState(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function buscar(e) {
    e?.preventDefault();
    if (q.trim().length < 2) { setErro("Digite o nome ou o código do produto."); return; }
    setErro(""); setCarregando(true);
    try {
      const r = await api.get("/api/relatorios/top-volume", { params: { q: q.trim(), mes }, timeout: 60000 });
      setD(r.data);
    } catch (er) { setErro(er.response?.data?.error || "Erro ao buscar."); setD(null); }
    finally { setCarregando(false); }
  }

  function excel() {
    if (!d?.top?.length) return;
    const linhas = d.top.map((t) => ({ "#": t.pos, "Cód. PDV": Number(t.cod_pdv) || t.cod_pdv, PDV: t.nome, Setor: t.setor, RN: t.rn, "Dia de visita": t.dia_visita, "Volume (HL)": t.hl, "SKUs": t.skus }));
    const ws = XLSX.utils.json_to_sheet(linhas); const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Top 20");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(d.skus.map((s) => ({ "Cód.": s.cod, Produto: s.nome, "HL": s.hl, PDVs: s.pdvs }))), "Produtos encontrados");
    XLSX.writeFile(wb, `Top20_${q.trim().replace(/\W+/g, "_")}_${d.mes}.xlsx`);
  }

  return (
    <div style={S.box}>
      <form onSubmit={buscar} style={S.barra}>
        <input style={S.input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Produto: nome ou código (ex.: stella pure gold 600, 33857)" autoFocus />
        <select style={S.sel} value={mes} onChange={(e) => setMes(e.target.value)}>
          {meses.map((m) => <option key={m} value={m}>{rot(m)}</option>)}
        </select>
        <button style={S.btn} type="submit" disabled={carregando}>{carregando ? "Buscando..." : "🔎 Buscar"}</button>
        {d?.top?.length > 0 && <button type="button" style={S.btn2} onClick={excel}>⬇ Excel</button>}
      </form>
      <p style={S.nota}>Várias palavras = o nome do produto precisa ter todas. Volume entregue no mês (mesma base da HOP). Soma todos os SKUs encontrados.</p>
      {erro && <p style={S.erro}>{erro}</p>}

      {d && (
        <>
          <div style={S.resumo}>
            <b style={{ color: VERDE }}>{d.skus.length} produto(s)</b> · {d.total_pdvs} PDVs compraram · {hl(d.total_hl)} HL em {rot(d.mes)}
            {d.skus.length > 0 && (
              <div style={S.skus}>{d.skus.map((s) => <span key={s.cod} style={S.chip}>{s.cod} · {s.nome} <b>({hl(s.hl)} HL)</b></span>)}</div>
            )}
          </div>
          {d.top.length === 0 ? <p style={S.nota}>Nenhuma venda desse produto no mês.</p> : (
            <div style={{ overflowX: "auto" }}>
              <table style={S.tab}>
                <thead><tr>{["#", "Cód. PDV", "PDV", "RN", "Dia de visita", "Volume (HL)"].map((h) => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {d.top.map((t) => (
                    <tr key={t.cod_pdv} style={S.tr}>
                      <td style={{ ...S.td, color: VERDE, fontWeight: 700 }}>{t.pos}º</td>
                      <td style={S.td}>{t.cod_pdv}</td>
                      <td style={{ ...S.td, textAlign: "left" }}>{t.nome}</td>
                      <td style={S.td}>{t.setor}{t.rn ? ` · ${t.rn.split(" ")[0]}` : ""}</td>
                      <td style={S.td}>{t.dia_visita || "—"}</td>
                      <td style={{ ...S.td, fontWeight: 700 }}>{hl(t.hl)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const S = {
  box: { display: "flex", flexDirection: "column", gap: 10 },
  barra: { display: "flex", gap: 8, flexWrap: "wrap" },
  input: { flex: "1 1 280px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, color: "#fff", padding: "10px 12px", fontSize: "0.9rem", fontFamily: "inherit" },
  sel: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, color: "#fff", padding: "10px 12px", fontFamily: "inherit" },
  btn: { background: "linear-gradient(135deg, #7DBA3D, #2E7D32)", color: "#0c1410", border: "none", borderRadius: 10, padding: "10px 16px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
  btn2: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.8)", borderRadius: 10, padding: "10px 14px", cursor: "pointer", fontFamily: "inherit" },
  nota: { color: "rgba(255,255,255,0.45)", fontSize: "0.78rem", margin: 0 },
  erro: { color: "#f87171", fontSize: "0.85rem", margin: 0 },
  resumo: { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 12px", fontSize: "0.86rem", color: "rgba(255,255,255,0.8)" },
  skus: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 },
  chip: { fontSize: "0.72rem", background: "rgba(125,186,61,0.1)", border: "1px solid rgba(125,186,61,0.3)", borderRadius: 8, padding: "3px 8px", color: "rgba(255,255,255,0.8)" },
  tab: { width: "100%", borderCollapse: "collapse", fontSize: "0.86rem" },
  th: { padding: "8px 10px", color: "rgba(255,255,255,0.5)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)" },
  tr: { borderBottom: "1px solid rgba(255,255,255,0.05)" },
  td: { padding: "8px 10px", color: "rgba(255,255,255,0.85)", textAlign: "center", whiteSpace: "nowrap" },
};
