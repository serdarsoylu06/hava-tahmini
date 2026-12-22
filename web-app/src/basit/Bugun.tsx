/** "Bugün" şeridi: önümüzdeki 24 saatin yağışı; kar sınırı; güneşin doğuşu, batışı ve gökteki yeri; UV; görüş; ay
 * evresi. Hepsi zaten indirilmiş tahminden hesaplanır, ek istek gitmez. */
import { ay, SINODIK } from "../hesap/deniz";
import type { GunlukTablo, Tablo } from "../veri/tipler";
import { baskinPolen, gorusAdi, gunesKonumu, kaliteDuzeyi, karSiniri, mmYaz, polenDuzeyi, sureYaz, uvDuzeyi, YAGIS_ADI, type YagisTuru, yagisTuru } from "./metin";

const saat = (t: string | null) => (t ? t.slice(11, 16) : "—");

/** Güneşin günlük yayı: doğuştan batışa yarım elips; güneş, günün geçen kısmı kadar ilerlemiş çizilir. */
function GunesYayi({ konum }: { konum: number | null }) {
  const a = konum == null ? null : Math.PI * (1 - konum);                      // soldan (doğuş) sağa (batış)
  return (
    <svg className="bg-yay" viewBox="0 0 120 56" aria-hidden="true">
      <path d="M8 50A52 44 0 0 1 112 50" className="bg-yol" />
      <path d="M2 50h116" className="bg-ufuk" />
      {a != null && <circle cx={60 + 52 * Math.cos(a)} cy={50 - 44 * Math.sin(a)} r="6" className="bg-gunes" />}
    </svg>
  );
}

/** Ayın görünen yüzü: aydınlık kısım ay yaşına göre çizilir (büyürken sağdan, küçülürken soldan dolar). */
function AySimgesi({ yas }: { yas: number }) {
  const p = yas / SINODIK, r = 15, kenar = r * Math.abs(Math.cos(2 * Math.PI * p));
  const buyuyor = p < 0.5, hilal = buyuyor ? p < 0.25 : p > 0.75;
  // sağ yarım daire + aydınlık sınırı (yarım elips); küçülen ayda çizim yatay çevrilir
  const yol = `M20 ${20 - r}A${r} ${r} 0 0 1 20 ${20 + r}A${kenar.toFixed(1)} ${r} 0 0 ${hilal ? 0 : 1} 20 ${20 - r}Z`;
  return (
    <svg className="bg-ay" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={r} className="bg-ay-karanlik" />
      <path d={yol} className="bg-ay-aydinlik" transform={buyuyor ? undefined : "translate(40 0) scale(-1 1)"} />
    </svg>
  );
}

/** `kalite`: hava kalitesi ve polen tablosu (şimdiden başlar); alınamadıysa null, yükleniyorsa undefined. */
export function Bugun({ simdi, saatlik, gunluk, rakim = null, kalite }: { simdi: string; saatlik: Tablo; gunluk: GunlukTablo; rakim?: number | null; kalite?: Tablo | null }) {
  const gi = Math.max(gunluk.gun.indexOf(simdi.slice(0, 10)), 0);
  const dogus = gunluk.gunDogumu[gi] ?? null, batis = gunluk.gunBatimi[gi] ?? null;
  const si = saatlik.zaman.findIndex((z) => z >= `${simdi.slice(0, 13)}:00`);
  const uvDizi = saatlik.sutun.uv_index ?? [], gorusDizi = saatlik.sutun.visibility ?? [];
  const uv = si >= 0 ? uvDizi[si] ?? null : null, gorus = si >= 0 ? gorusDizi[si] ?? null : null;
  // bugünün en yüksek UV değeri ve saati
  const bugun = saatlik.zaman.map((z, i) => ({ z, v: uvDizi[i] ?? null })).filter((x) => x.z.startsWith(simdi.slice(0, 10)) && x.v != null);
  const tepe = bugun.reduce<{ z: string; v: number } | null>((en, x) => (en == null || x.v! > en.v ? { z: x.z, v: x.v! } : en), null);
  const a = ay(simdi), uzunluk = dogus && batis ? sureYaz(dogus, batis) : null;
  const konum = gunesKonumu(simdi, dogus, batis);
  // önümüzdeki 24 saatin yağışı (mm, kar dahil su karşılığı) ve en çok hangi türde düştüğü
  const s24 = (ad: string) => (si >= 0 ? (saatlik.sutun[ad] ?? []).slice(si, si + 24) : []);
  const mmDizi = s24("precipitation"), karDizi = s24("snowfall"), kodDizi = s24("weather_code");
  const mm = mmDizi.reduce<number>((t, x) => t + (x ?? 0), 0), karCm = karDizi.reduce<number>((t, x) => t + (x ?? 0), 0);
  const turSayisi = new Map<YagisTuru, number>();
  mmDizi.forEach((x, i) => { const t = yagisTuru(x, karDizi[i], kodDizi[i]); if (t) turSayisi.set(t, (turSayisi.get(t) ?? 0) + 1); });
  const yagisliSaat = [...turSayisi.values()].reduce((t, x) => t + x, 0);
  const baskin = [...turSayisi.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  // kar sınırı: önümüzdeki 24 saatin en düşük donma seviyesinden
  const donmalar = s24("freezing_level_height").filter((x): x is number => x != null);
  const donma = donmalar.length ? Math.min(...donmalar) : null, sinir = karSiniri(donma);
  const aqi = kalite?.sutun.european_aqi?.[0] ?? null, pm25 = kalite?.sutun.pm2_5?.[0] ?? null;
  const kd = aqi == null ? null : kaliteDuzeyi(aqi), polen = kalite ? baskinPolen(kalite) : null;

  return (
    <dl className="bg">
      <div className="yz bg-kart">
        <dt>Yağış · 24 saat</dt>
        <dd className="bg-buyuk">{mm < 0.1 ? "0" : mmYaz(mm).replace(" mm", "")}<small>mm</small></dd>
        <dd className="bg-ek">{yagisliSaat === 0 ? "Yağış beklenmiyor" : `${yagisliSaat} saat ${baskin ? YAGIS_ADI[baskin] : "yağış"}${karCm >= 0.5 ? ` · ${karCm.toFixed(1).replace(".", ",")} cm kar` : ""}`}</dd>
      </div>
      <div className="yz bg-kart">
        <dt>Kar sınırı</dt>
        <dd className="bg-buyuk">{sinir == null ? "—" : sinir.toLocaleString("tr-TR")}<small>{sinir == null ? "" : "m"}</small></dd>
        <dd className="bg-ek">{donma == null ? "Veri yok"
          : `Donma seviyesi ${(Math.round(donma / 100) * 100).toLocaleString("tr-TR")} m${rakim != null && sinir != null && sinir <= rakim + 100 ? " · bu yükseklikte yağış kar olabilir" : ""}`}</dd>
      </div>
      <div className="yz bg-kart">
        <dt>Güneş</dt>
        <dd className="bg-gorsel"><GunesYayi konum={konum} /></dd>
        <dd><b>{saat(dogus)}</b> doğuş · <b>{saat(batis)}</b> batış</dd>
        <dd className="bg-ek">{uzunluk ? `Gün ${uzunluk}` : "Güneş bugün doğmuyor ya da batmıyor"}{konum == null && uzunluk ? " · şu an gece" : ""}</dd>
      </div>
      <div className="yz bg-kart">
        <dt>UV</dt>
        <dd className="bg-buyuk">{uv == null ? "—" : Math.round(uv)}<small>{uv == null ? "" : uvDuzeyi(uv)}</small></dd>
        <dd className="bg-ek">{tepe && tepe.v >= 1 ? `Bugün en çok ${Math.round(tepe.v)} (${tepe.z.slice(11, 16)})` : "Bugün UV çok düşük"}</dd>
        {tepe && tepe.v >= 6 && <dd className="bg-ek">Öğle saatlerinde güneş kremi ve şapka iyi olur.</dd>}
      </div>
      <div className="yz bg-kart">
        <dt>Görüş</dt>
        <dd className="bg-buyuk">{gorus == null ? "—" : gorus >= 10000 ? Math.round(gorus / 1000) : (gorus / 1000).toFixed(1).replace(".", ",")}<small>km</small></dd>
        <dd className="bg-ek">{gorus == null ? "Veri yok" : gorusAdi(gorus)}</dd>
      </div>
      <div className="yz bg-kart">
        <dt>Hava kalitesi</dt>
        <dd className="bg-buyuk">{aqi == null ? "—" : Math.round(aqi)}<small>{kd?.ad ?? ""}</small></dd>
        <dd className="bg-ek">{kalite === undefined ? "Yükleniyor…" : aqi == null ? "Veri alınamadı" : `Avrupa endeksi${pm25 != null ? ` · ince toz ${Math.round(pm25)} µg/m³` : ""}`}</dd>
        {kd && (kd.seviye === "dikkat" || kd.seviye === "tehlike") && <dd className="bg-ek">Astım ve kalp hastaları dışarıda uzun süre yorucu iş yapmasın.</dd>}
      </div>
      <div className="yz bg-kart">
        <dt>Polen</dt>
        <dd className="bg-buyuk bg-kelime">{kalite == null ? "—" : polen ? polenDuzeyi(polen.tane) : "Yok"}</dd>
        <dd className="bg-ek">{kalite === undefined ? "Yükleniyor…" : kalite === null ? "Veri alınamadı" : polen ? `En yoğun: ${polen.ad} (${Math.round(polen.tane)} tane/m³)` : "Önümüzdeki 24 saatte polen beklenmiyor"}</dd>
      </div>
      <div className="yz bg-kart">
        <dt>Ay</dt>
        <dd className="bg-gorsel"><AySimgesi yas={a.yas} /></dd>
        <dd><b>{a.ad}</b></dd>
        <dd className="bg-ek">%{Math.round(a.aydinlanma)} aydınlık</dd>
      </div>
    </dl>
  );
}
