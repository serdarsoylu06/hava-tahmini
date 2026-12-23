/** Basit modun düz dille yazılmış metinleri ve küçük sınıflandırmaları. Bento sayfasındaki (web/hava-bento.html)
 * Sade modun karşılığıdır; eşikler oradakiyle aynıdır. Teknik terim kullanılmaz. */
import { yonAdi } from "../ortak/cografya";
import { GUNLER, haftaGunu } from "../ortak/zaman";
import type { Anlik, Deger, Tablo } from "../veri/tipler";

export type HavaTuru = "acik" | "bulutlu" | "sis" | "yagmur" | "kar" | "firtina";
export type GunEvresi = "gece" | "dogus" | "ogle" | "batim";
export type GunTuru = "acik" | "parcali" | "bulutlu" | "sis" | "hafif" | "yagmur" | "kar" | "firtina";

const KAR_KOD = [71, 73, 75, 77, 85, 86];

/** Manzaradaki hava canlandırması için kaba tür. */
export function havaTuru(kod: Deger): HavaTuru {
  if (kod == null) return "acik";
  if (kod >= 95) return "firtina";
  if (KAR_KOD.includes(kod)) return "kar";
  if (kod >= 51) return "yagmur";
  if (kod === 45 || kod === 48) return "sis";
  if (kod === 3) return "bulutlu";
  return "acik";
}

const dakika = (t: string) => Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16));

/** Günün evresi: gün doğumundan sonraki ve gün batımından önceki 90 dakika ayrı renklenir. */
export function gunEvresi(simdi: string, dogus: string | null, batis: string | null): GunEvresi {
  if (!dogus || !batis) return "ogle";
  const sm = dakika(simdi), dg = dakika(dogus), bt = dakika(batis);
  if (sm < dg || sm >= bt) return "gece";
  if (sm < dg + 90) return "dogus";
  if (sm >= bt - 90) return "batim";
  return "ogle";
}

/** 10 günlük kartlardaki dairenin türü. */
export function gunTuru(kod: Deger): GunTuru {
  if (kod == null || kod <= 1) return "acik";
  if (kod === 2) return "parcali";
  if (kod === 3) return "bulutlu";
  if (kod === 45 || kod === 48) return "sis";
  if ([51, 53, 55, 56, 57].includes(kod)) return "hafif";
  return havaTuru(kod) as GunTuru;
}

export const DAIRE: Readonly<Record<GunTuru, string>> = {
  acik: "#F1D24E", parcali: "#C6E066", bulutlu: "#AEC0B6", sis: "#AEC0B6", yagmur: "#5E9A6A", hafif: "#8CBF5A",
  kar: "#DCE8F0", firtina: "#5E9A6A",
};

export function ruzgarAdi(w: number): string {
  return w < 6 ? "Sakin" : w < 20 ? "Hafif esinti" : w < 39 ? "Orta rüzgâr" : w < 50 ? "Kuvvetli rüzgâr" : w < 75 ? "Sert rüzgâr" : "Fırtına";
}

/** Bir saatin Basit modda kullanılan değerleri. Eksik ölçüm null kalır; yağış olasılığı yoksa 0 sayılmaz, null'dur. */
export interface Saat {
  zaman: string;
  sicaklik: Deger;
  hissedilen: Deger;
  ciy: Deger;
  olasilik: Deger;
  ruzgar: Deger;
  hamle: Deger;
  basinc: Deger;
  kod: Deger;
  gece: boolean;
  /** Yağış miktarı (mm, kar dahil su karşılığı); kar (cm); donma seviyesi (m). Eski kayıtlarda olmayabilir. */
  miktar?: Deger;
  kar?: Deger;
  donma?: Deger;
}

/** Tablonun `bas` sırasından başlayan `adet` saati. */
export function saatler(t: Tablo, bas: number, adet: number): Saat[] {
  const s = (ad: string, i: number): Deger => t.sutun[ad]?.[i] ?? null;
  const sonuc: Saat[] = [];
  for (let i = Math.max(bas, 0); i < Math.min(bas + adet, t.zaman.length); i++) {
    sonuc.push({ zaman: t.zaman[i]!, sicaklik: s("temperature_2m", i), hissedilen: s("apparent_temperature", i), ciy: s("dew_point_2m", i),
                 olasilik: s("precipitation_probability", i), ruzgar: s("wind_speed_10m", i), hamle: s("wind_gusts_10m", i),
                 basinc: s("pressure_msl", i), kod: s("weather_code", i), gece: s("is_day", i) === 0,
                 miktar: s("precipitation", i), kar: s("snowfall", i), donma: s("freezing_level_height", i) });
  }
  return sonuc;
}

export type YagisTuru = "yagmur" | "kar" | "karisik" | "donan";
export const YAGIS_ADI: Readonly<Record<YagisTuru, string>> = { yagmur: "yağmur", kar: "kar", karisik: "karla karışık", donan: "donan yağmur" };
const DONAN_KOD = [56, 57, 66, 67];

/** Bir saatin yağış türü: hava kodu donan yağmur diyorsa donan; kar yağıyorsa ve kod yağmur/sağanaksa karla karışık;
 * yalnızca kar varsa kar; öteki yağış yağmurdur. Yağış yoksa (0,1 mm altı) null. */
export function yagisTuru(miktar: Deger | undefined, kar: Deger | undefined, kod: Deger | undefined): YagisTuru | null {
  if ((miktar ?? 0) < 0.1 && (kar ?? 0) <= 0) return null;
  if (kod != null && DONAN_KOD.includes(kod)) return "donan";
  if ((kar ?? 0) > 0) return kod != null && !KAR_KOD.includes(kod) && kod >= 51 && kod < 95 ? "karisik" : "kar";
  return "yagmur";
}

/** Kar sınırı (m): kar genellikle donma seviyesinin ~300 m altına kadar erimeden iner. 100 m'ye yuvarlanır. */
export function karSiniri(donma: Deger | undefined): number | null {
  return donma == null ? null : Math.max(0, Math.round((donma - 300) / 100) * 100);
}

/** Ansambl üyelerinin günlük en yüksek sıcaklıkta %10–%90 ayrışması (°C) → tahmin güveni. Eşik 5 °C, uyarılardaki
 * "Belirsizlik artıyor" ile aynı. */
export type Guven = "yuksek" | "orta" | "dusuk";
export function guvenDuzeyi(ayrisma: Deger | undefined): Guven | null {
  return ayrisma == null ? null : ayrisma < 3 ? "yuksek" : ayrisma < 5 ? "orta" : "dusuk";
}

const toplam = (v: readonly (Deger | undefined)[]) => v.reduce<number>((t, x) => t + (x ?? 0), 0);
/** "4 mm", "0,4 mm"; 0,1 mm altı boş. */
export function mmYaz(x: number): string {
  return x < 0.1 ? "" : x < 10 ? `${x.toFixed(1).replace(".", ",").replace(",0", "")} mm` : `${Math.round(x)} mm`;
}

const enBuyuk = (v: readonly Deger[]) => v.reduce<number | null>((m, x) => (x != null && (m === null || x > m) ? x : m), null);
const gunSaat = (z: string) => `${GUNLER[haftaGunu(z)]} ${z.slice(11, 16)}`;
const yuv = (x: number) => Math.round(x);

/** Manzara kartındaki bir-iki cümlelik özet: yağış, gece sıcaklığı, sis ve sert rüzgâr (en çok üç cümle). */
export function ozetCumle(s: readonly Saat[]): string {
  const c: string[] = [];
  const yag = s.findIndex((x) => (x.olasilik ?? 0) >= 50);
  if (yag < 0) {
    const pMax = enBuyuk(s.slice(0, 12).map((x) => x.olasilik)), tMax = enBuyuk(s.slice(0, 12).map((x) => x.sicaklik));
    c.push(`Önümüzdeki 12 saat ${(pMax ?? 0) < 20 ? "kuru" : "yer yer yağış olasılıklı"}${tMax === null ? "" : `, sıcaklık en çok ${yuv(tMax)}°`}.`);
  } else {
    const mm = mmYaz(toplam(s.slice(0, 24).map((x) => x.miktar)));
    c.push(`${gunSaat(s[yag]!.zaman)} civarında yağış olasılığı %${yuv(enBuyuk(s.map((x) => x.olasilik))!)}’e çıkıyor${mm ? `; 24 saatte yaklaşık ${mm}` : ""}.`);
    // yağış varken kar sınırı düşükse (2.000 m altı) yüksek kesimler için kar notu
    const sinir = karSiniri(s[yag]!.donma);
    if (sinir != null && sinir < 2000) c.push(sinir <= 100 ? "Yağış kar olarak düşebilir." : `Kar sınırı yaklaşık ${sinir.toLocaleString("tr-TR")} m; yükseklerde kar.`);
  }
  const ilkGece = s.findIndex((x) => x.gece);
  let enSoguk: Saat | null = null;
  for (let i = ilkGece; i >= 0 && i < s.length && s[i]!.gece; i++) {
    const x = s[i]!;
    if (x.sicaklik != null && (enSoguk === null || x.sicaklik < enSoguk.sicaklik!)) enSoguk = x;
  }
  if (enSoguk) c.push(`Gece sıcaklık ${yuv(enSoguk.sicaklik!)}°’ye iniyor (${gunSaat(enSoguk.zaman)}).`);
  const sis = s.find((x) => x.kod === 45 || x.kod === 48 ||
    (x.sicaklik != null && x.ciy != null && x.ruzgar != null && x.sicaklik - x.ciy <= 1 && x.ruzgar < 6));
  if (sis) c.push(`${gunSaat(sis.zaman)}’ten itibaren sis olabilir.`);
  const sert = s.find((x) => (x.hamle ?? 0) >= 40);
  if (sert && c.length < 3) c.push(`${gunSaat(sert.zaman)}’ten sonra rüzgâr sertleşiyor (hamle ${yuv(enBuyuk(s.map((x) => x.hamle))!)} km/s).`);
  return c.slice(0, 3).join(" ");
}

/** Giyim ve şemsiye önerisi. */
export function oneri(a: Anlik, s: readonly Saat[]): string {
  const d = a.deger, p: string[] = [];
  const pMax = enBuyuk(s.slice(0, 12).map((x) => x.olasilik)) ?? 0, his = d.apparent_temperature;
  if (d.weather_code != null && KAR_KOD.includes(d.weather_code)) p.push("kar yağıyor; kaymayan ayakkabı giy");
  else if (pMax >= 50) p.push("şemsiye al");
  if (his != null) {
    p.push(his < 5 ? "kalın mont gerekir" : his < 12 ? "mont ya da kalın ceket iyi olur" : his < 19 ? "ince bir ceket yeter"
      : his >= 28 ? "hafif giyin, yanına su al" : "hava giyim açısından rahat");
  }
  if (d.is_day === 1 && (d.uv_index ?? 0) >= 6) p.push("güneş kremi sür");
  if ((d.wind_gusts_10m ?? 0) >= 50) p.push("rüzgâr sert, açık alanda dikkat");
  if (!p.length) return "";
  const m = p.join("; ");
  return `${m.charAt(0).toLocaleUpperCase("tr")}${m.slice(1)}.`;
}

/** Rüzgârın estiği yön (16'lı pusula kısaltması) → "…dan/…den" hâli, sekiz ana yöne yuvarlanmış. */
const YON_DAN: Readonly<Record<string, string>> = {
  K: "kuzeyden", KKD: "kuzeyden", KD: "kuzeydoğudan", DKD: "doğudan", D: "doğudan", DGD: "doğudan", GD: "güneydoğudan", GGD: "güneyden",
  G: "güneyden", GGB: "güneyden", GB: "güneybatıdan", BGB: "batıdan", B: "batıdan", BKB: "batıdan", KB: "kuzeybatıdan", KKB: "kuzeyden",
};

/** Basit görünümün olgu ızgarasındaki bir satır: simge, ad, büyük değer ve kısa açıklama. */
export interface Olgu {
  ad: string;
  /** Büyük yazılan değer, birimiyle ("8 km/s", "%46", "Yok"). */
  deger: string;
  /** Değerin altındaki kısa açıklama. */
  ek: string;
  simge: "yagis" | "ruzgar" | "nem" | "basinc" | "kalite" | "kar";
  /** Ekran okuyucu için tam cümle. */
  sesli: string;
}

const yaz = (x: Deger | undefined) => (x == null ? "—" : String(yuv(x)));

/** Olgu ızgarasının dört temel satırı: yağış, rüzgâr, nem, basınç. `s`: şu andan başlayan (en az 24) saat,
 * `basinc3SaatOnce`: üç saat önceki basınç (eğilim için). Halka göstergelerin yerini aldı: halkaların ölçeği
 * (1020 hPa neyin yüzdesi?) bir şey anlatmıyordu. */
export function olgular(a: Anlik, s: readonly Saat[], basinc3SaatOnce: Deger): Olgu[] {
  const d = a.deger, s24 = s.slice(0, 24);
  const pMax = enBuyuk(s24.map((x) => x.olasilik)), pSaat = s24.find((x) => x.olasilik === pMax);
  const mm = mmYaz(toplam(s24.map((x) => x.miktar))), karCm = toplam(s24.map((x) => x.kar));
  const w = d.wind_speed_10m, nem = d.relative_humidity_2m, basinc = d.pressure_msl;
  const fark = d.temperature_2m != null && d.dew_point_2m != null ? d.temperature_2m - d.dew_point_2m : null;
  const egilim = basinc != null && basinc3SaatOnce != null ? basinc - basinc3SaatOnce : null;
  const yon = d.wind_direction_10m == null ? null : YON_DAN[yonAdi(d.wind_direction_10m)] ?? null;
  return [
    { ad: "Yağış", simge: "yagis", deger: pMax === null ? "—" : pMax < 20 ? "Yok" : `%${yuv(pMax)}`,
      ek: pMax === null ? "olasılık verisi yok" : pMax < 20 ? "24 saat kuru"
        : `en çok ${pSaat!.zaman.slice(11, 16)} civarı${mm ? `, ${mm}` : ""}${karCm >= 0.5 ? `, ${karCm.toFixed(1).replace(".", ",")} cm kar` : ""}`,
      sesli: pMax === null ? "Yağış olasılığı bilinmiyor" : pMax < 20 ? "Önümüzdeki 24 saat kuru" : `Önümüzdeki 24 saatte yağış olasılığı en çok yüzde ${yuv(pMax)}${mm ? `, toplam ${mm}` : ""}` },
    { ad: "Rüzgâr", simge: "ruzgar", deger: w == null ? "—" : `${yuv(w)} km/s`,
      ek: w == null ? "veri yok" : `${yon ? `${yon}, ` : ""}${ruzgarAdi(w).toLocaleLowerCase("tr")}`,
      sesli: w == null ? "Rüzgâr bilinmiyor" : `Rüzgâr saatte ${yuv(w)} kilometre${yon ? `, ${yon}` : ""}` },
    { ad: "Nem", simge: "nem", deger: nem == null ? "—" : `%${yuv(nem)}`,
      ek: nem == null ? "veri yok" : fark !== null && fark <= 2 ? "çok nemli, sis olabilir" : nem >= 70 ? "nemli" : nem <= 35 ? "kuru" : "rahat",
      sesli: nem == null ? "Nem bilinmiyor" : `Nem yüzde ${yuv(nem)}` },
    { ad: "Basınç", simge: "basinc", deger: basinc == null ? "—" : `${yaz(basinc)} hPa`,
      ek: basinc == null ? "veri yok" : egilim === null ? "deniz seviyesinde"
        : egilim <= -1 ? "düşüyor, hava bozabilir" : egilim >= 1 ? "yükseliyor, hava açabilir" : "durağan",
      sesli: basinc == null ? "Basınç bilinmiyor" : `Basınç ${yuv(basinc)} hektopaskal` },
  ];
}

/** Gökyüzü şeridinin bir saatlik diliminin türü: hava kodundan. Kar kodları ve karla karışık yağış kar, öteki
 * yağışlar (çisenti, sağanak, fırtına) yağmur sayılır. Kod yoksa null (dilim boş çizilir). */
export type GokTuru = "acik" | "parcali" | "kapali" | "sis" | "yagmur" | "kar";
export const GOK_ADI: Readonly<Record<GokTuru, string>> = { acik: "açık", parcali: "parçalı", kapali: "kapalı", sis: "sis", yagmur: "yağmur", kar: "kar" };
export function gokTuru(kod: Deger | undefined, miktar?: Deger, kar?: Deger): GokTuru | null {
  if (kod == null) return null;
  const tur = yagisTuru(miktar, kar, kod);
  if (KAR_KOD.includes(kod) || tur === "kar" || tur === "karisik") return "kar";
  if (kod >= 51) return "yagmur";
  if (kod === 45 || kod === 48) return "sis";
  return kod === 3 ? "kapali" : kod === 2 ? "parcali" : "acik";
}

/** UV indeksinin adı (Dünya Sağlık Örgütü basamakları). */
export function uvDuzeyi(uv: number): string {
  return uv < 3 ? "Düşük" : uv < 6 ? "Orta" : uv < 8 ? "Yüksek" : uv < 11 ? "Çok yüksek" : "Aşırı";
}

/** Görüş mesafesinin (metre) adı; sis sınırı 1 km (hesap/yorum.ts'teki uyarı eşiğiyle aynı). */
export function gorusAdi(metre: number): string {
  return metre < 1000 ? "Sis" : metre < 4000 ? "Puslu" : metre < 10000 ? "Orta" : metre < 20000 ? "İyi" : "Çok iyi";
}

/** İki yerel zaman arasındaki süre: "9 sa 54 dk". Bitiş başlangıçtan önceyse null. */
export function sureYaz(bas: string, son: string): string | null {
  const dk = dakika(son) - dakika(bas);
  return dk < 0 ? null : `${Math.floor(dk / 60)} sa ${dk % 60} dk`;
}

/** Güneşin gökteki yolu üzerindeki yeri: doğuşta 0, batışta 1; gece (ufkun altında) null. */
export function gunesKonumu(simdi: string, dogus: string | null, batis: string | null): number | null {
  if (!dogus || !batis) return null;
  const s = dakika(simdi), d = dakika(dogus), b = dakika(batis);
  return s < d || s > b || b <= d ? null : (s - d) / (b - d);
}

/** Avrupa hava kalitesi endeksi (EAQI) düzeyleri: 20'şer basamak. */
export function kaliteDuzeyi(aqi: number): { ad: string; seviye: "iyi" | "orta" | "dikkat" | "tehlike" } {
  return aqi < 20 ? { ad: "İyi", seviye: "iyi" } : aqi < 40 ? { ad: "Makul", seviye: "iyi" } : aqi < 60 ? { ad: "Orta", seviye: "orta" }
    : aqi < 80 ? { ad: "Kötü", seviye: "dikkat" } : aqi < 100 ? { ad: "Çok kötü", seviye: "tehlike" } : { ad: "Son derece kötü", seviye: "tehlike" };
}

export const POLEN_ADI: Readonly<Record<string, string>> = {
  alder_pollen: "kızılağaç", birch_pollen: "huş", grass_pollen: "çimen", mugwort_pollen: "pelin", olive_pollen: "zeytin", ragweed_pollen: "kanarya otu",
};
/** Bir polen türünün düzeyi (tane/m³). Eşikler türden türe değişir; burada alerjisi olanlar için yaygın kullanılan
 * kaba sınırlar: 10 altı düşük, 50 altı orta, 150 altı yüksek, üstü çok yüksek. */
export function polenDuzeyi(tane: number): "yok" | "düşük" | "orta" | "yüksek" | "çok yüksek" {
  return tane < 1 ? "yok" : tane < 10 ? "düşük" : tane < 50 ? "orta" : tane < 150 ? "yüksek" : "çok yüksek";
}
/** Önümüzdeki 24 saatte en yoğun polen türü ve en yüksek değeri; hiç polen yoksa null. */
export function baskinPolen(t: Tablo, saat = 24): { ad: string; tane: number } | null {
  let en: { ad: string; tane: number } | null = null;
  for (const [ad, ad_tr] of Object.entries(POLEN_ADI)) {
    for (const v of (t.sutun[ad] ?? []).slice(0, saat)) if (v != null && v >= 1 && (en === null || v > en.tane)) en = { ad: ad_tr, tane: v };
  }
  return en;
}
