/** Basit (Özet) görünüm: sade, telefon öncelikli hava durumu ekranı. Yer başlığı; manzara ve olgular; gökyüzü şeridi;
 * dikkat edilecekler, 10 gün ve bugünün ayrıntıları. Masaüstünde manzara ile olgular yan yana, şerit tam genişlikte,
 * altta üç sütun (Dikkat | 10 gün | Bugün). */
import { useMemo, useState } from "react";
import { ansamblGuveni, uyarilar } from "../hesap/yorum";
import { useVeri } from "../sayfa/ortak";
import { haftaGunu } from "../ortak/zaman";
import type { Istemci } from "../veri/istemci";
import { ansambl, havaKalitesi, simdiden, simdikiSaat } from "../veri/openMeteo";
import type { Deger, Konum, Tahmin } from "../veri/tipler";
import { Bugun } from "./Bugun";
import { GokSeridi } from "./GokSeridi";
import { gunBasligi, Gunler } from "./Gunler";
import { Manzara } from "./Manzara";
import { kaliteDuzeyi, karSiniri, type Olgu, olgular, oneri, ozetCumle, saatler } from "./metin";
import { Olgular } from "./Olgular";
import { Uyarilar } from "./Uyarilar";

/** Uyarılar için taranan dönem (saat). */
const UYARI_DONEMI = 120;
const GUN_UZUN = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function Basit({ istemci, konum, tahmin, kayitli, kaydet }: { istemci: Istemci; konum: Konum; tahmin: Tahmin; kayitli: boolean; kaydet: () => void }) {
  const [seciliGun, setSeciliGun] = useState(0);
  const { saatlik, gunluk, anlik } = tahmin;
  // Tahmin güveni: ECMWF ansamblının 51 üyesinin günlük en yüksek sıcaklıktaki ayrışması. Ayrı ve isteğe bağlı bir
  // istektir; alınamazsa sayfa güvensiz (eskisi gibi) çizilir.
  const ens = useVeri(() => ansambl(istemci, konum, "ecmwf_ifs025", "temperature_2m", 10).then((x) => ansamblGuveni(x.tablo)), [istemci, konum.lat, konum.lon]);
  const guven = ens.tur === "hazir" ? ens.veri : null;
  // hava kalitesi ve polen: ayrı ve isteğe bağlı istek (yükleniyor: undefined, alınamadı: null)
  const hk = useVeri(() => havaKalitesi(istemci, konum), [istemci, konum.lat, konum.lon]);
  const kalite = hk.tur === "hazir" ? hk.veri : hk.tur === "hata" ? null : undefined;
  const guvenGun = useMemo(() => (guven ? new Map<string, Deger>(guven.gun.map((g, i) => [g, guven.deger[i] ?? null])) : undefined), [guven]);

  const hesap = useMemo(() => {
    const simdi = simdikiSaat(tahmin.tz);
    const ilk = saatlik.zaman.findIndex((z) => z >= simdi), bas = ilk === -1 ? saatlik.zaman.length : ilk;
    const s48 = saatler(saatlik, bas, 48);
    const ileri = simdiden(saatlik, simdi);
    const donem = { zaman: ileri.zaman.slice(0, UYARI_DONEMI),
                    sutun: Object.fromEntries(Object.entries(ileri.sutun).map(([k, v]) => [k, v.slice(0, UYARI_DONEMI)])) };
    // kar sınırı: önümüzdeki 24 saatin en düşük donma seviyesinden
    const donmalar = s48.slice(0, 24).map((x) => x.donma).filter((x): x is number => x != null);
    const donma = donmalar.length ? Math.min(...donmalar) : null, sinir = karSiniri(donma);
    const kar: Olgu = { ad: "Kar sınırı", simge: "kar", deger: sinir == null ? "—" : `${sinir.toLocaleString("tr-TR")} m`,
      ek: donma == null ? "veri yok" : `donma ${(Math.round(donma / 100) * 100).toLocaleString("tr-TR")} m${tahmin.rakim != null && sinir != null && sinir <= tahmin.rakim + 100 ? ", burada kar olabilir" : ""}`,
      sesli: sinir == null ? "Kar sınırı bilinmiyor" : `Kar sınırı yaklaşık ${sinir} metre` };
    return {
      s48, kar,
      ozet: ozetCumle(saatler(saatlik, bas, 36)),
      oneri: oneri(anlik, s48.slice(0, 24)),
      olgular: olgular(anlik, s48, saatlik.sutun.pressure_msl?.[bas - 3] ?? null),
      uyarilar: donem.zaman.length ? uyarilar(donem, konum.rakim, guven) : [],
    };
  }, [tahmin, saatlik, anlik, konum.rakim, guven]);

  const aqi = kalite?.sutun.european_aqi?.[0] ?? null, kd = aqi == null ? null : kaliteDuzeyi(aqi);
  const kaliteOlgusu: Olgu = { ad: "Hava kalitesi", simge: "kalite", deger: aqi == null ? "—" : String(Math.round(aqi)),
    ek: kalite === undefined ? "yükleniyor…" : aqi == null ? "veri alınamadı" : kd!.ad.toLocaleLowerCase("tr"),
    sesli: aqi == null ? "Hava kalitesi bilinmiyor" : `Hava kalitesi endeksi ${Math.round(aqi)}, ${kd!.ad}` };

  const gosterilen = useMemo(() => {
    if (seciliGun === 0) return hesap.s48;
    const gun = gunluk.gun[seciliGun];
    return gun ? saatler(saatlik, saatlik.zaman.findIndex((z) => z.startsWith(gun)), 24) : hesap.s48;
  }, [seciliGun, hesap.s48, gunluk.gun, saatlik]);
  const g = (ad: string) => gunluk.sutun[ad]?.[0] ?? null;
  const t0 = anlik.zaman;
  const tarih = `${GUN_UZUN[haftaGunu(t0)]} ${Number(t0.slice(8, 10))} ${AYLAR[Number(t0.slice(5, 7)) - 1]}, ${t0.slice(11, 16)}`;

  return (
    <div className="bs">
      <div className="bs-bas">
        <div>
          <h2 className="bs-yer">{konum.ad}</h2>
          <p className="bs-tarih">{konum.bolge ? `${konum.bolge}. ` : ""}{tarih}.{tahmin.rakim != null && <> Deniz seviyesinden {Math.round(tahmin.rakim).toLocaleString("tr-TR")} m.</>}</p>
        </div>
        <button type="button" className="dugme bs-kaydet" aria-pressed={kayitli} onClick={kaydet}
                title={kayitli ? "Kayıtlı yerlerden çıkar" : "Bu yeri kaydet"} aria-label={kayitli ? "Kayıtlı yerlerden çıkar" : "Bu yeri kaydet"}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
          </svg>
        </button>
      </div>

      <div className="bs-ust">
        <Manzara konum={konum} anlik={anlik} enYuksek={g("temperature_2m_max")} enDusuk={g("temperature_2m_min")}
                 gunDogumu={gunluk.gunDogumu[0] ?? null} gunBatimi={gunluk.gunBatimi[0] ?? null} ozet={hesap.ozet} oneri={hesap.oneri} />
        <Olgular liste={[...hesap.olgular, kaliteOlgusu, hesap.kar]} />
      </div>

      <div id="saatlik" className="bs-serit">
        {gosterilen.length >= 2
          ? <GokSeridi key={seciliGun} saatler={gosterilen} ilkSimdi={seciliGun === 0}
                       baslik={(adet) => (
                         <>
                           <h2>{seciliGun === 0 ? `Önümüzdeki ${adet} saat` : gunBasligi(gunluk.gun[seciliGun]!)}</h2>
                           {seciliGun !== 0 && <button type="button" className="baglanti" onClick={() => setSeciliGun(0)}>Şimdiye dön</button>}
                         </>
                       )} />
          : <p className="bl-ac">Bu gün için saatlik veri yok.</p>}
      </div>

      <div className="bs-alt">
        <section aria-labelledby="bs-dikkat">
          <div className="bl"><h2 id="bs-dikkat">Dikkat</h2><span className="bl-ac">5 gün tarandı</span></div>
          <Uyarilar liste={hesap.uyarilar} />
        </section>
        <section aria-labelledby="bs-gunler">
          <div className="bl"><h2 id="bs-gunler">10 gün</h2>{guvenGun && guvenGun.size > 0 && <span className="bl-ac">~ güven düşük</span>}</div>
          <Gunler gunluk={gunluk} secili={seciliGun} guven={guvenGun}
                  sec={(i) => { setSeciliGun(i); document.getElementById("saatlik")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
        </section>
        <section aria-labelledby="bs-bugun">
          <div className="bl"><h2 id="bs-bugun">Bugün</h2></div>
          <Bugun simdi={anlik.zaman} saatlik={saatlik} gunluk={gunluk} kalite={kalite} />
        </section>
      </div>
    </div>
  );
}
