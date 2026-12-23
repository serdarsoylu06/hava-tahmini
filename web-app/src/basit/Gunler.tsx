import { durum } from "../ortak/hava";
import { GUNLER, haftaGunu } from "../ortak/zaman";
import type { Deger, GunlukTablo } from "../veri/tipler";
import { type Guven, guvenDuzeyi, mmYaz } from "./metin";
import { HavaSimgesi } from "../ortak/HavaSimgesi";

const GUN_UZUN = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const yuv = (x: number | null | undefined) => (x == null ? "—" : String(Math.round(x)));

export function gunBasligi(gun: string): string {
  return `${GUN_UZUN[haftaGunu(gun)]} ${gun.slice(8, 10)}.${gun.slice(5, 7)}`;
}

/** 10 günlük tahmin: geniş ekranda yan yana kartlar, telefonda dikey liste (yerleşim stil.css'te). Listede her günün
 * en düşük–en yüksek aralığı, on günün ortak ölçeğinde bir çubukla gösterilir. Bir güne dokununca saatleri yukarıda açılır. */
const GUVEN_ADI: Readonly<Record<Guven, string>> = { yuksek: "yüksek", orta: "orta", dusuk: "düşük" };

/** `guven`: gün → ansambl ayrışması (°C); yoksa (ansambl alınamadı) güven gösterilmez. */
export function Gunler({ gunluk, secili, sec, guven }: { gunluk: GunlukTablo; secili: number; sec: (i: number) => void; guven?: ReadonlyMap<string, Deger> }) {
  const s = (ad: string, i: number) => gunluk.sutun[ad]?.[i] ?? null;
  const sayilar = (ad: string) => (gunluk.sutun[ad] ?? []).filter((x): x is number => x != null);
  const taban = Math.min(...sayilar("temperature_2m_min")), tavan = Math.max(...sayilar("temperature_2m_max"));
  const yuzde = (x: number) => (tavan > taban ? ((x - taban) / (tavan - taban)) * 100 : 0);
  return (
    <>
      <ol className="gk">
        {gunluk.gun.map((g, i) => {
          const kod = s("weather_code", i), pp = s("precipitation_probability_max", i) ?? 0, dr = durum(kod);
          const mm = mmYaz(s("precipitation_sum", i) ?? 0), gv = guvenDuzeyi(guven?.get(g));
          const mn = s("temperature_2m_min", i), mx = s("temperature_2m_max", i);
          const ad = i === 0 ? "Bugün" : GUNLER[haftaGunu(g)]!;
          return (
            <li key={g}>
              <button type="button" className="yz" aria-pressed={secili === i} onClick={() => sec(i)}
                      aria-label={`${i === 0 ? "Bugün, gün boyu" : GUN_UZUN[haftaGunu(g)]}: ${dr}${pp >= 20 ? `, yağış olasılığı yüzde ${Math.round(pp)}${mm ? `, ${mm}` : ""}` : ""}${gv ? `, tahmin güveni ${GUVEN_ADI[gv]}` : ""}, en yüksek ${yuv(s("temperature_2m_max", i))}, en düşük ${yuv(s("temperature_2m_min", i))} derece. Saatlerini göster.`}>
                <span className="gk-ad">{ad}<small>{i === 0 ? "gün boyu" : `${g.slice(8, 10)}.${g.slice(5, 7)}`}</small></span>
                <HavaSimgesi kod={kod} boy={34} />
                <span className="gk-yagis">{pp >= 20 && <>%{Math.round(pp)}{mm && <small>{mm}</small>}</>}</span>
                <span className="gk-derece">
                  <small>{yuv(mn)}°</small>
                  <span className="gk-cubuk" aria-hidden="true">
                    {mn != null && mx != null && <i style={{ left: `${yuzde(mn).toFixed(1)}%`, width: `${(yuzde(mx) - yuzde(mn)).toFixed(1)}%` }} />}
                  </span>
                  <b>{gv === "dusuk" && <span className="gk-belirsiz" aria-hidden="true">~</span>}{yuv(mx)}°</b>
                </span>
                <span className="gk-durum">{dr}{pp >= 20 && <><br />yağış %{Math.round(pp)}{mm && ` · ${mm}`}</>}{gv && gv !== "yuksek" && <><br /><span className={`gk-guven ${gv}`}>güven {GUVEN_ADI[gv]}</span></>}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="gl">Kalın sayı günün en yüksek, soluk sayı en düşük sıcaklığı; mavi yazı yağış olasılığı ve miktarı.{guven && guven.size > 0 && " ~ işareti: ansambl üyeleri o gün 5 °C'den fazla ayrışıyor, tek sayıya değil aralığa güven."} Bir güne dokun: saatleri yukarıdaki şeritte açılır.</p>
    </>
  );
}
