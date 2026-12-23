/** "Bugün" tablosu: güneşin doğuşu ve batışı, gün uzunluğu, UV, görüş, polen ve ay. Kısa değerler iki sütunlu tabloda
 * durur; yağış, kar sınırı ve hava kalitesi olgu ızgarasındadır (Olgular.tsx). Hepsi zaten indirilmiş tahminden
 * hesaplanır; polen hava kalitesi isteğinden gelir. */
import { ay, SINODIK } from "../hesap/deniz";
import type { ReactNode } from "react";
import type { GunlukTablo, Tablo } from "../veri/tipler";
import { baskinPolen, gorusAdi, kaliteDuzeyi, polenDuzeyi, sureYaz, uvDuzeyi } from "./metin";

const saat = (t: string | null) => (t ? t.slice(11, 16) : "—");

/** Ayın görünen yüzü: aydınlık kısım ay yaşına göre çizilir (büyürken sağdan, küçülürken soldan dolar). */
function AySimgesi({ yas }: { yas: number }) {
  const p = yas / SINODIK, r = 15, kenar = r * Math.abs(Math.cos(2 * Math.PI * p));
  const buyuyor = p < 0.5, hilal = buyuyor ? p < 0.25 : p > 0.75;
  // sağ yarım daire + aydınlık sınırı (yarım elips); küçülen ayda çizim yatay çevrilir
  const yol = `M20 ${20 - r}A${r} ${r} 0 0 1 20 ${20 + r}A${kenar.toFixed(1)} ${r} 0 0 ${hilal ? 0 : 1} 20 ${20 - r}Z`;
  return (
    <svg className="bg-ay" width="18" height="18" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={r} className="bg-ay-karanlik" />
      <path d={yol} className="bg-ay-aydinlik" transform={buyuyor ? undefined : "translate(40 0) scale(-1 1)"} />
    </svg>
  );
}

/** `kalite`: hava kalitesi ve polen tablosu (şimdiden başlar); alınamadıysa null, yükleniyorsa undefined. */
export function Bugun({ simdi, saatlik, gunluk, kalite }: { simdi: string; saatlik: Tablo; gunluk: GunlukTablo; kalite?: Tablo | null }) {
  const gi = Math.max(gunluk.gun.indexOf(simdi.slice(0, 10)), 0);
  const dogus = gunluk.gunDogumu[gi] ?? null, batis = gunluk.gunBatimi[gi] ?? null;
  const si = saatlik.zaman.findIndex((z) => z >= `${simdi.slice(0, 13)}:00`);
  const uvDizi = saatlik.sutun.uv_index ?? [], gorusDizi = saatlik.sutun.visibility ?? [];
  const uv = si >= 0 ? uvDizi[si] ?? null : null, gorus = si >= 0 ? gorusDizi[si] ?? null : null;
  // bugünün en yüksek UV değeri ve saati
  const bugun = saatlik.zaman.map((z, i) => ({ z, v: uvDizi[i] ?? null })).filter((x) => x.z.startsWith(simdi.slice(0, 10)) && x.v != null);
  const tepe = bugun.reduce<{ z: string; v: number } | null>((en, x) => (en == null || x.v! > en.v ? { z: x.z, v: x.v! } : en), null);
  const a = ay(simdi), uzunluk = dogus && batis ? sureYaz(dogus, batis) : null;
  const aqi = kalite?.sutun.european_aqi?.[0] ?? null, kd = aqi == null ? null : kaliteDuzeyi(aqi);
  const polen = kalite ? baskinPolen(kalite) : null;
  const satirlar: [string, ReactNode][] = [
    ["Gün doğumu", saat(dogus)],
    ["Gün batımı", saat(batis)],
    ["Gün uzunluğu", uzunluk ?? "güneş doğmuyor ya da batmıyor"],
    ["UV şimdi", uv == null ? "—" : `${Math.round(uv)}, ${uvDuzeyi(uv).toLocaleLowerCase("tr")}`],
    ["UV en çok", tepe && tepe.v >= 1 ? `${Math.round(tepe.v)}, saat ${tepe.z.slice(11, 16)}` : "çok düşük"],
    ["Görüş", gorus == null ? "—" : `${gorus >= 10000 ? Math.round(gorus / 1000) : (gorus / 1000).toFixed(1).replace(".", ",")} km, ${gorusAdi(gorus).toLocaleLowerCase("tr")}`],
    ["Polen", kalite === undefined ? "yükleniyor…" : kalite === null ? "alınamadı" : polen ? `${polenDuzeyi(polen.tane)}, en çok ${polen.ad}` : "yok"],
    ["Ay", <><AySimgesi yas={a.yas} />{a.ad.toLocaleLowerCase("tr")}, %{Math.round(a.aydinlanma)}</>],
  ];
  return (
    <div className="bg-tablo">
      <dl>
        {satirlar.map(([ad, deger]) => <div key={ad}><dt>{ad}</dt><dd>{deger}</dd></div>)}
      </dl>
      {tepe && tepe.v >= 6 && <p className="bg-not">Öğle saatlerinde güneş kremi ve şapka iyi olur.</p>}
      {kd && (kd.seviye === "dikkat" || kd.seviye === "tehlike") && <p className="bg-not">Hava kalitesi {kd.ad.toLocaleLowerCase("tr")}: astım ve kalp hastaları dışarıda uzun süre yorucu iş yapmasın.</p>}
    </div>
  );
}
