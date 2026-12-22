/** 24 saatlik çizelge: üstte sıcaklık, altında yağış olasılığı ve yağış miktarı; gölgeli şeritler gece.
 * Her ölçü aynı zaman eksenini paylaşan ayrı bir panelde durur, böylece her birinin kendi ekseni okunur.
 * Olasılık "yağar mı", miktar "ne kadar" sorusunu cevaplar: %60 çiseleme de olabilir, sağanak da. */
import { useMemo } from "react";
import { Cizelge, IpucuBasligi, IpucuSatiri, type Panel } from "../grafik/Cizelge";
import { araliklar } from "../grafik/olcek";
import { simgeCizimi } from "../ortak/HavaSimgesi";
import { gunTuru, mmYaz, type Saat, YAGIS_ADI, type YagisTuru, yagisTuru } from "./metin";

const YESIL = "#2E6B3A", MAVI = "#2A6FB0";
/** Yağış türünün rengi: yağmur mavi, kar açık gri-mavi, karla karışık arası, donan yağmur kırmızı (tehlikeli). */
const TUR_RENGI: Readonly<Record<YagisTuru, string>> = { yagmur: MAVI, kar: "#8FA9BD", karisik: "#6E8FA8", donan: "#B5352B" };
const derece = (v: number | null) => (v == null ? "—" : `${Math.round(v)}°`);
const yuzde = (v: number | null) => (v == null ? "—" : `%${Math.round(v)}`);

export function Saatlik({ saatler, ilkSimdi }: { saatler: readonly Saat[]; ilkSimdi: boolean }) {
  const c = useMemo(() => {
    const turler = saatler.map((x) => yagisTuru(x.miktar, x.kar, x.kod));
    const yagisVar = turler.some(Boolean);
    const gorulen = [...new Set(turler.filter((t): t is YagisTuru => t != null))];
    const turlerYazisi = `Yağış (mm)${gorulen.some((t) => t !== "yagmur") ? ": " + gorulen.map((t) => YAGIS_ADI[t]).join(", ") : ""}`;
    const miktarYaz = (i: number) => { const t = turler[i], x = saatler[i]!; return t ? `${mmYaz(x.miktar ?? 0) || "iz"} ${YAGIS_ADI[t]}${(x.kar ?? 0) > 0 ? ` (${(x.kar ?? 0).toFixed(1).replace(".", ",")} cm kar)` : ""}` : "yok"; };
    const paneller: Panel[] = [
      { baslik: "Sıcaklık (°C)", boy: 118, ustBosluk: 52, hedef: 3, bicim: (v) => `${String(v).replace(".", ",")}°`,
        simge: { enAz: 48, ciz: (i) => simgeCizimi(gunTuru(saatler[i]!.kod), saatler[i]!.gece) },
        seriler: [{ tur: "cizgi", deger: saatler.map((x) => x.sicaklik), renk: YESIL, kalinlik: 3, etiket: { enAz: 48, bicim: (v) => `${Math.round(v)}°` } }] },
      { baslik: "Yağış olasılığı", boy: 52, taban: 0, tavan: 100, cizgiler: [0, 50, 100], bicim: (v) => `%${v}`,
        seriler: [{ tur: "cubuk", deger: saatler.map((x) => x.olasilik), renk: MAVI }] },
      ...(yagisVar ? [{ baslik: turlerYazisi, boy: 52, taban: 0, tavan: Math.max(2, ...saatler.map((x) => x.miktar ?? 0)), hedef: 2, bicim: (v: number) => String(v).replace(".", ","),
        seriler: [{ tur: "cubuk" as const, deger: saatler.map((x) => ((x.miktar ?? 0) >= 0.1 ? x.miktar! : null)), renk: MAVI, renkler: turler.map((t) => (t ? TUR_RENGI[t] : null)) }] }] : []),
    ];
    const saat = (i: number) => (i === 0 && ilkSimdi ? "Şimdi" : saatler[i]!.zaman.slice(11, 16));
    return {
      paneller,
      golge: araliklar(saatler.map((x) => x.gece)),
      xEtiket: (i: number) => (i === 0 ? (ilkSimdi ? "Şimdi" : saatler[0]!.zaman.slice(11, 13)) : Number(saatler[i]!.zaman.slice(11, 13)) % 3 === 0 && i > 1 ? saatler[i]!.zaman.slice(11, 13) : null),
      ipucu: (i: number) => (
        <>
          <IpucuBasligi>{saat(i)}{saatler[i]!.gece ? " · gece" : ""}</IpucuBasligi>
          <IpucuSatiri renk={YESIL} ad="Sıcaklık" deger={derece(saatler[i]!.sicaklik)} />
          <IpucuSatiri ad="Hissedilen" deger={derece(saatler[i]!.hissedilen)} />
          <IpucuSatiri renk={MAVI} ad="Yağış olasılığı" deger={yuzde(saatler[i]!.olasilik)} />
          {yagisVar && <IpucuSatiri renk={turler[i] ? TUR_RENGI[turler[i]!] : undefined} ad="Yağış" deger={miktarYaz(i)} />}
        </>
      ),
      tablo: { basliklar: ["Saat", "Sıcaklık", "Hissedilen", "Yağış olasılığı", "Yağış"],
               satir: (i: number) => [saat(i), derece(saatler[i]!.sicaklik), derece(saatler[i]!.hissedilen), yuzde(saatler[i]!.olasilik), miktarYaz(i)] },
    };
  }, [saatler, ilkSimdi]);

  return <Cizelge n={saatler.length} bant paneller={c.paneller} golge={c.golge} xEtiket={c.xEtiket} ipucu={c.ipucu} tablo={c.tablo}
                  etiket="Sıcaklık ve yağış olasılığı çizelgesi" />;
}
