import type { Olgu } from "./metin";

/** Olgu simgeleri (24×24 çizgi çizim). */
const SIMGE: Readonly<Record<Olgu["simge"], string>> = {
  yagis: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  ruzgar: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  nem: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM9 14a3 3 0 0 0 3 3",
  basinc: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 12l4-3",
  kalite: "M4 9h9a3 3 0 1 0-3-3M4 13h13M4 17h7a3 3 0 1 1-3 3",
  kar: "M3 19l6-9 4 5 3-4 5 8zM12 4v4M10 6h4",
};

/** Şu anki havanın olguları: simge, ad, büyük değer, kısa açıklama. Masaüstünde manzaranın yanında panel,
 * telefonda manzaranın altında iki sütunlu ızgara. */
export function Olgular({ liste }: { liste: readonly Olgu[] }) {
  return (
    <dl className="og">
      {liste.map((o) => (
        <div key={o.ad} className="og-satir">
          <svg className="og-simge" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={SIMGE[o.simge]} /></svg>
          <dt>{o.ad}</dt>
          <dd className="og-deger">{o.deger}</dd>
          <dd className="og-ek">{o.ek}</dd>
        </div>
      ))}
    </dl>
  );
}
