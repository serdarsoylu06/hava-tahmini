import type { Uyari } from "../hesap/yorum";

/** "Dikkat" listesi: tek kart içinde kısa satırlar. Soldaki çizginin rengi türü söyler (kırmızı tehlike, sarı dikkat,
 * mavi bilgi, yeşil iyi); başlık ne olduğunu, ilk cümle ne zaman ve ne kadar olduğunu, soluk cümle neden önemli
 * olduğunu söyler. Hangi Uzman grafiğinde izleneceği burada yer almaz. */
export function Uyarilar({ liste }: { liste: readonly Uyari[] }) {
  return (
    <div className="uyl">
      {liste.length > 0 ? (
        <ul>
          {liste.map((u) => (
            <li key={u.baslik} className={`uyl-${u.seviye}`}>
              <h3>{u.baslik}</h3>
              <p>{u.ozet}</p>
              <p className="uyl-neden">{u.neden}</p>
            </li>
          ))}
        </ul>
      ) : <p className="uyl-bos">Önümüzdeki 5 günde dikkat gerektiren bir durum görünmüyor.</p>}
      <p className="uyl-kaynak">Modelden otomatik çıkarıldı. Resmî uyarılar için <a href="https://www.mgm.gov.tr/meteouyari/turkiye.aspx" target="_blank" rel="noreferrer">MGM</a>.</p>
    </div>
  );
}
