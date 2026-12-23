/** Gökyüzü şeridi: önümüzdeki saatlerin tek bakışta okunduğu bant. Her saat bir dilimdir; dilimin rengi gökyüzünü
 * (açık, parçalı, kapalı, sis, yağmur, kar) söyler, gece dilimleri koyulaşır. Bandın üstündeki çizgi sıcaklık,
 * altından sarkan çubuklar yağış miktarıdır. Basit görünümde önümüzdeki saatleri anlatır; aynı bant (GokBandi)
 * Uzman görünümde haritanın zaman çubuğu olur: iki görünüm aynı nesneyle konuşur. */
import { type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import { durum } from "../ortak/hava";
import { GUNLER, haftaGunu } from "../ortak/zaman";
import { GOK_ADI, type GokTuru, gokTuru, mmYaz, type Saat } from "./metin";

const GUN_UZUN = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const SIRA: readonly GokTuru[] = ["acik", "parcali", "kapali", "sis", "yagmur", "kar"];
const yuv = (x: number | null | undefined) => (x == null ? "—" : String(Math.round(x)));

/** Öğenin piksel genişliği (yeniden boyutlanınca güncellenir): şerit ölçeklenmeden, yazılar keskin çizilir. */
export function useGenislik(ref: RefObject<HTMLElement | null>): number {
  const [g, setG] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setG(Math.round(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => { if (e) setG(Math.round(e.contentRect.width)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return g;
}

/** Bir saatin ekran okuyucu ve ayrıntı satırı için tam açıklaması. */
function saatYazisi(x: Saat, simdi: boolean): string {
  const mm = mmYaz(x.miktar ?? 0);
  return `${simdi ? "Şimdi" : `${GUN_UZUN[haftaGunu(x.zaman)]} ${x.zaman.slice(11, 16)}`}: ${durum(x.kod).toLocaleLowerCase("tr")}, ${yuv(x.sicaklik)}°`
    + `${x.hissedilen != null && x.sicaklik != null && Math.round(x.hissedilen) !== Math.round(x.sicaklik) ? ` (hissedilen ${yuv(x.hissedilen)}°)` : ""}`
    + `${x.olasilik == null ? "" : x.olasilik < 10 && !mm ? ", yağış beklenmiyor" : `, yağış olasılığı %${Math.round(x.olasilik)}`}${mm ? `, ${mm}` : ""}`
    + `${x.ruzgar != null ? `, rüzgâr ${Math.round(x.ruzgar)} km/s` : ""}.`;
}

export interface GokSeridiOzellik {
  /** Gösterilecek saatler (en çok 48). Dar ekranda ilk 36'sı çizilir. */
  saatler: readonly Saat[];
  /** İlk saat "şimdi" mi (yoksa seçilen bir günün saatleri gösteriliyor). */
  ilkSimdi: boolean;
  /** Başlık; gösterilen saat sayısına göre yazılır ("Önümüzdeki 36 saat"). */
  baslik: (adet: number) => ReactNode;
}

const BOY = 140, UST = 18, BANT_UST = 70, BANT_BOY = 36, BANT_ALT = BANT_UST + BANT_BOY, YAZI = 136;

export function GokSeridi({ saatler, ilkSimdi, baslik }: GokSeridiOzellik) {
  const kutu = useRef<HTMLDivElement>(null);
  const gen = useGenislik(kutu);
  const adet = Math.min(saatler.length, gen >= 640 ? 48 : 36);
  const [secili, setSecili] = useState<number | null>(null);

  const c = useMemo(() => {
    const s = saatler.slice(0, adet), w = adet ? gen / adet : 0;
    const turler = s.map((x) => gokTuru(x.kod, x.miktar, x.kar));
    const ts = s.map((x) => x.sicaklik).filter((x): x is number => x != null);
    const tmin = ts.length ? Math.min(...ts) : 0, tmax = ts.length ? Math.max(...ts) : 1;
    const y = (t: number) => UST + 6 + (BANT_UST - 14 - UST - 6) * (1 - (t - tmin) / (tmax - tmin || 1));
    const xm = (i: number) => i * w + w / 2;
    // sıcaklık çizgisi: eksik saatte kopar
    let yol = "", acik = false;
    s.forEach((x, i) => {
      if (x.sicaklik == null) { acik = false; return; }
      yol += `${acik ? "L" : "M"}${xm(i).toFixed(1)} ${y(x.sicaklik).toFixed(1)}`; acik = true;
    });
    // sıcaklık etiketleri: en yüksek ve en düşük saat, aralarda altı saatte bir (yakındakiler atlanır)
    const imax = s.findIndex((x) => x.sicaklik === tmax), imin = s.findIndex((x) => x.sicaklik === tmin);
    const etiketler = new Set<number>([imax, imin].filter((i) => i >= 0));
    s.forEach((x, i) => {
      if (x.sicaklik != null && Number(x.zaman.slice(11, 13)) % 6 === 0 && [...etiketler].every((j) => Math.abs(j - i) >= 3 && Math.abs(j - i) * w >= 30)) etiketler.add(i);
    });
    // alt satır: gün adları gece yarısında, saatler üç saatte bir; ilk dilimde "Şimdi"
    const gunler = s.flatMap((x, i) => (i > 0 && x.zaman.slice(11, 13) === "00" ? [i] : []));
    const saatEtiketi = s.flatMap((x, i) => {
      const h = Number(x.zaman.slice(11, 13));
      if (i === 0 || h % 3 !== 0 || h === 0) return [];
      if (i * w < (ilkSimdi ? 40 : 22) || gunler.some((g) => i >= g && (i - g) * w < 30)) return [];
      return [i];
    });
    const tepe = Math.max(4, ...s.map((x) => x.miktar ?? 0));
    return { s, w, turler, yol, y, xm, etiketler: [...etiketler], gunler, saatEtiketi, tepe,
             gorulen: SIRA.filter((t) => turler.includes(t)), gece: s.some((x) => x.gece) };
  }, [saatler, adet, gen, ilkSimdi]);

  const sec = (e: PointerEvent<HTMLDivElement>) => {
    if (!c.w) return;
    const r = e.currentTarget.getBoundingClientRect();
    setSecili(Math.min(Math.max(Math.floor((e.clientX - r.left) / c.w), 0), c.s.length - 1));
  };
  const tus = (e: KeyboardEvent<HTMLDivElement>) => {
    const son = c.s.length - 1, i = secili ?? -1;
    const yeni = e.key === "ArrowRight" ? Math.min(i + 1, son) : e.key === "ArrowLeft" ? Math.max(i - 1, 0)
      : e.key === "Home" ? 0 : e.key === "End" ? son : e.key === "Escape" ? null : undefined;
    if (yeni === undefined) return;
    e.preventDefault();
    setSecili(yeni);
  };
  const sx = secili != null ? c.s[secili] : undefined;
  const ayrinti = sx ? saatYazisi(sx, ilkSimdi && secili === 0) : "Bir saate dokun ya da üzerine gel: gökyüzü, sıcaklık, yağış ve rüzgâr.";

  return (
    <section className="gs" aria-label="Saat saat gökyüzü, sıcaklık ve yağış">
      <div className="bl gs-bas">{baslik(adet)}</div>
      <div ref={kutu} className="gs-alan" tabIndex={0} role="slider" aria-label="Saat seç" aria-valuemin={0} aria-valuemax={Math.max(c.s.length - 1, 0)}
           aria-valuenow={secili ?? 0} aria-valuetext={sx ? ayrinti : "Saat seçilmedi"} onKeyDown={tus}
           onPointerDown={sec} onPointerMove={sec} onPointerLeave={(e) => { if (e.pointerType === "mouse") setSecili(null); }}>
        {gen > 0 && (
          <svg width={gen} height={BOY} viewBox={`0 0 ${gen} ${BOY}`} aria-hidden="true">
            {c.s.map((x, i) => (
              <g key={x.zaman}>
                <rect x={i * c.w} y={BANT_UST} width={c.w + 0.5} height={BANT_BOY} className={`gs-d gs-${c.turler[i] ?? "yok"}`} />
                {x.gece && <rect x={i * c.w} y={BANT_UST} width={c.w + 0.5} height={BANT_BOY} className="gs-gece" />}
                {(x.miktar ?? 0) >= 0.1 && (
                  <rect x={i * c.w + c.w * 0.2} y={BANT_ALT + 2} width={Math.max(c.w * 0.6, 1.5)} height={Math.max(2, ((x.miktar ?? 0) / c.tepe) * 16)}
                        className={c.turler[i] === "kar" ? "gs-mm kar" : "gs-mm"} rx="1" />
                )}
              </g>
            ))}
            {c.gunler.map((i) => <line key={`g${i}`} x1={i * c.w} x2={i * c.w} y1={BANT_UST - 6} y2={BOY - 2} className="gs-gun" />)}
            <path d={c.yol} className="gs-cizgi" />
            {c.etiketler.map((i) => {
              const t = c.s[i]!.sicaklik!;
              const x = Math.min(Math.max(c.xm(i), 12), gen - 12);
              return <text key={`t${i}`} x={x} y={c.y(t) - 7} className="gs-derece" textAnchor="middle">{Math.round(t)}°</text>;
            })}
            {c.saatEtiketi.map((i) => <text key={`s${i}`} x={c.xm(i)} y={YAZI} className="gs-saat" textAnchor="middle">{c.s[i]!.zaman.slice(11, 13)}</text>)}
            {/* gün adı gece yarısı çizgisinin sağında; "Şimdi" yazısına çok yakınsa yazılmaz (çizgi kalır) */}
            {c.gunler.filter((i) => !ilkSimdi || i * c.w >= 46).map((i) => <text key={`a${i}`} x={i * c.w + 4} y={YAZI} className="gs-gunadi">{GUNLER[haftaGunu(c.s[i]!.zaman)]}</text>)}
            {ilkSimdi
              ? <><rect x={0} y={BANT_UST - 6} width={3} height={BANT_BOY + 12} rx="1.5" className="gs-simdi" /><text x={0} y={YAZI} className="gs-simdi-yazi">Şimdi</text></>
              : <text x={0} y={YAZI} className="gs-saat">{c.s[0]?.zaman.slice(11, 13)}</text>}
            {secili != null && (
              <rect x={secili * c.w - 1} y={BANT_UST - 3} width={c.w + 2} height={BANT_BOY + 6} rx="2" className="gs-secili" />
            )}
          </svg>
        )}
      </div>
      <p className="gs-ayrinti" aria-live="polite">{ayrinti}</p>
      <ul className="gs-lejant" aria-label="Renklerin anlamı">
        {c.gorulen.map((t) => <li key={t}><i className={`gs-d gs-${t}`} />{GOK_ADI[t]}</li>)}
        {c.gece && <li><i className="gs-d gs-kapali gs-lejant-gece" />gece dilimleri koyu</li>}
        <li><i className="gs-lejant-cizgi" />sıcaklık</li>
      </ul>
      <details className="cz-tablo">
        <summary>Saatleri tablo olarak göster</summary>
        <div className="cz-tablo-ic">
          <table>
            <thead><tr><th>Saat</th><th>Gökyüzü</th><th>Sıcaklık</th><th>Hissedilen</th><th>Yağış olasılığı</th><th>Yağış</th><th>Rüzgâr</th></tr></thead>
            <tbody>
              {c.s.map((x, i) => (
                <tr key={x.zaman}>
                  <td>{i === 0 && ilkSimdi ? "Şimdi" : `${GUNLER[haftaGunu(x.zaman)]} ${x.zaman.slice(11, 16)}`}</td>
                  <td>{durum(x.kod)}</td><td>{yuv(x.sicaklik)}°</td><td>{yuv(x.hissedilen)}°</td>
                  <td>{x.olasilik == null ? "—" : `%${Math.round(x.olasilik)}`}</td><td>{mmYaz(x.miktar ?? 0) || "—"}</td><td>{x.ruzgar == null ? "—" : `${Math.round(x.ruzgar)} km/s`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

/** Uzman görünümün zaman çubuğundaki ince bant: haritanın her zaman adımı için bir dilim (adımlar eşit genişlikte,
 * kaydırıcının sırasıyla aynı). `cocuk` bandın üstüne saydam konan kaydırıcıdır: sürükleme, klavye ve ekran okuyucu
 * onu kullanır. Fındık rengi imleç "şimdi"dir; başka bir zamana gidildiyse imlecin üstündeki "Şimdi" düğmesi geri getirir. */
export function GokBandi({ dilimler, simdi, secili, simdiyeDon, cocuk }: {
  dilimler: readonly { zaman: string; tur: GokTuru | null; gece: boolean }[];
  /** "Şimdi"ye en yakın dilimin sırası, yoksa null. */
  simdi: number | null;
  /** Haritada gösterilen dilimin sırası. */
  secili: number | null;
  /** Verilirse imlecin üstünde "Şimdi" düğmesi çıkar. */
  simdiyeDon?: () => void;
  cocuk: ReactNode;
}) {
  const kutu = useRef<HTMLDivElement>(null);
  const gen = useGenislik(kutu);
  const n = dilimler.length, w = n ? gen / n : 0;
  const gunler = dilimler.flatMap((d, i) => (i === 0 || d.zaman.slice(0, 10) !== dilimler[i - 1]!.zaman.slice(0, 10) ? [i] : []));
  return (
    <div ref={kutu} className="gb">
      {gen > 0 && n > 0 && (
        <svg width={gen} height={46} viewBox={`0 0 ${gen} 46`} aria-hidden="true">
          {dilimler.map((d, i) => (
            <g key={d.zaman}>
              <rect x={i * w} y={14} width={w + 0.5} height={16} className={`gs-d gs-${d.tur ?? "yok"}`} />
              {d.gece && <rect x={i * w} y={14} width={w + 0.5} height={16} className="gs-gece" />}
            </g>
          ))}
          {gunler.map((i, k) => (
            <g key={`g${i}`}>
              {i > 0 && <line x1={i * w} x2={i * w} y1={10} y2={44} className="gs-gun" />}
              {((gunler[k + 1] ?? n) - i) * w >= 28 && <text x={i * w + 4} y={43} className="gs-gunadi">{GUNLER[haftaGunu(dilimler[i]!.zaman)]}</text>}
            </g>
          ))}
          {simdi != null && <rect x={simdi * w + w / 2 - 1.5} y={9} width={3} height={26} rx="1.5" className="gs-simdi" />}
          {secili != null && <rect x={secili * w + w / 2 - Math.max(w, 6) / 2} y={11} width={Math.max(w, 6)} height={22} rx="2" className="gs-secili" />}
        </svg>
      )}
      {cocuk}
      {simdiyeDon && simdi != null && gen > 0 && (
        <button type="button" className="gb-simdi" style={{ left: Math.min(Math.max(simdi * w + w / 2, 24), gen - 24) }} onClick={simdiyeDon}>Şimdi</button>
      )}
    </div>
  );
}
