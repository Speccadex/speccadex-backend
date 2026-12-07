# Speccadex – Backend

A Speccadex közös backendje, amelyet a webes, az asztali és a mobil alkalmazás is használ.

## Tech stack
- NestJS (Node.js / TypeScript)
- Drizzle ORM
- PostgreSQL
- Swagger / OpenAPI dokumentáció
- Better-auth autentikáció

## Felelősök
Közös munka (Tóth Kristóf Antal, Vincze Dominik, Papp-hegyi Ákos). Az adatbázis és a backend tervezése közösen történik.

## Kapcsolódó repók
- speccadex-web
- speccadex-desktop
- speccadex-mobile

## Státusz
Fejlesztés alatt. Az adatbázis-séma, a migráció, a seed és az árfrissítő elkészült.

---

## Adatbázis

### Fájlok

| Fájl | Leírás |
| --- | --- |
| [`database/schema.dbml`](database/schema.dbml) | A teljes séma DBML formátumban (megnyitható a [dbdiagram.io](https://dbdiagram.io) oldalon) |
| [`src/db/schema.ts`](src/db/schema.ts) | Drizzle táblák (a `"case"` tábla neve a kódban `pcCase`) |
| [`src/db/relations.ts`](src/db/relations.ts) | Drizzle relációk (`db.query...` `with` lekérdezésekhez) |
| [`drizzle/`](drizzle/) | Generált SQL migrációk |
| [`src/db/seed.ts`](src/db/seed.ts) | Idempotens seed script |
| [`src/db/seed-data/`](src/db/seed-data/) | Seed adatok: alkatrész-katalógus, ellenőrzött árpillanatkép (`prices.ts`) és közösségi mintaadat |
| [`src/db/sync-prices.ts`](src/db/sync-prices.ts) | Új és használt árak automatikus frissítése |
| [`src/db/speccadex_seeded.sql`](src/db/speccadex_seeded.sql) | Az eredeti `pg_dump` mentés (csak referencia) |

### Táblák

- **Felhasználók és tartalom:** `users`, `builds`, `posts`, `comments`
- **Alkatrészek:** `case`, `cpu`, `cpu_cooler`, `fan`, `gpu`, `mobo`, `psu`, `ram`, `storage`
  – mindegyikben `new_price` (új ár) és `used_price` (használt ár) HUF-ban, valamint `deleted` (soft delete)
- **Kapcsolótáblák:** `build_fans`, `build_rams`, `build_storages` (darabszámmal: `quantity`)

---

## Lokális beállítás

### 1. Előfeltételek

- [Node.js](https://nodejs.org/) 22 vagy újabb (npm-mel)
- Egy futó PostgreSQL szerver (14 vagy újabb)

### 2. Függőségek telepítése

```bash
npm install
```

### 3. Üres adatbázis létrehozása

Pl. `psql`-lel:

```bash
psql -U postgres -c "CREATE DATABASE speccadex;"
```

(Vagy pgAdminban: *Databases → Create → Database…*, név: `speccadex`.)

### 4. `.env` fájl

Hozz létre a projekt gyökerében egy `.env` fájlt (ez a `.gitignore` miatt nem kerül fel a repóba):

```env
DATABASE_URL=postgres://postgres:JELSZO@localhost:5432/speccadex
```

Formátum: `postgres://FELHASZNALO:JELSZO@HOST:PORT/ADATBAZIS`. A scriptek és a `drizzle-kit` a `dotenv` csomaggal automatikusan beolvassák.

### 5. Migrációk futtatása

```bash
npm run db:migrate
```

Ez a `drizzle/` mappában lévő migrációkat futtatja le az üres adatbázison: létrehozza mind a 16 táblát, az elsődleges, egyedi és idegen kulcsokat. Az alkalmazott migrációkat a Drizzle a `drizzle.__drizzle_migrations` táblában tartja nyilván, így a parancs többször is biztonságosan futtatható.

### 6. Mintaadatok betöltése (seed)

```bash
npm run db:seed
```

Betölti:

**Alkatrész-katalógus** ([`src/db/seed-data/components.ts`](src/db/seed-data/components.ts)) – 205 alkatrész, mindegyik **új és használt HUF-árral**:

| Tábla | Darab | Lefedettség |
| --- | --- | --- |
| `cpu` | 33 | AMD AM4 (Ryzen 5000), AM5 (Ryzen 7000/9000, X3D), Intel LGA1700 (12–14. gen), LGA1851 (Core Ultra 200S) |
| `gpu` | 32 | NVIDIA RTX 30/40/50, AMD RX 6000/7000/9000, Intel Arc |
| `mobo` | 24 | AM4, AM5, LGA1700 (DDR4 és DDR5), LGA1851; ATX / Micro-ATX / Mini-ITX |
| `storage` | 22 | NVMe (PCIe 4.0/5.0), SATA SSD, HDD |
| `ram` | 20 | DDR4 és DDR5, 8–64 GB |
| `case` | 19 | ATX, Micro-ATX, Mini-ITX |
| `cpu_cooler` | 19 | léghűtők és 240/360-as AIO-k |
| `psu` | 19 | 500–1000 W, Bronze–Titanium, ATX 3.x (12VHPWR) is |
| `fan` | 17 | 120/140 mm, RGB és normál |

**Közösségi mintaadat** ([`src/db/seed-data/community.ts`](src/db/seed-data/community.ts)) – kitalált szereplők, `example.com` címekkel:
- 6 felhasználó (`testuser`, 4 felhasználó és egy `admin` szerepkörű),
- 8 összerakott gép (`builds`) a `build_rams` / `build_storages` / `build_fans` sorokkal (publikus és privát is, belépőtől a csúcskategóriáig),
- 6 poszt és 9 komment.

A mintafelhasználók jelszó-hash-e helykitöltő (`seed-placeholder-not-a-real-hash`), a hitelesítés bevezetésekor cserélendő.

A seed **idempotens**: többszöri futtatáskor nem hoz létre duplikátumot és nem dob hibát. Alkatrészeknél a név a kulcs: ha már létezik, csak a hiányzó (`NULL`) mezőit tölti ki (specifikációt és árat is), a meglévő értékeket – pl. az árfrissítő árait – nem írja felül. Buildeknél a (tulajdonos, cím), posztoknál a (szerző, cím), kommenteknél a (poszt, szerző, szöveg) a kulcs.

> A specifikációk gyártói adatlapok alapján készültek; a max. RAM-sebesség, az M.2/SATA-darabszám és a táp-csatlakozószámok revíziónként eltérhetnek, ezeket érdemes szúrópróbaszerűen ellenőrizni. Új alkatrészt a megfelelő tömbbe felvéve, majd a seedet újrafuttatva lehet hozzáadni.

**Árak:** a [`components.ts`](src/db/seed-data/components.ts) árai 2026. novemberi becslések (a használt ár ott az új ár kb. 65%-a). Ezeket felülírja az utolsó ellenőrzött árfrissítés pillanatképe, a [`src/db/seed-data/prices.ts`](src/db/seed-data/prices.ts): azoknál az alkatrészeknél, ahol a `db:sync-prices` bolti vagy HardverApró-árat talált, a seed ezeket az árakat tölti be. Ha egy már feltöltött adatbázisban is a seed áraira akarod állítani az alkatrészeket:

```bash
npm run db:seed -- --reset-prices
```

### Gyors összefoglaló

```bash
npm install
# .env → DATABASE_URL=...
npm run db:migrate
npm run db:seed
```

---

## Árfrissítés (`db:sync-prices`)

```bash
npm run db:sync-prices              # árak frissítése az adatbázisban
npm run db:sync-prices -- --dry-run # csak kiírja a számolt árakat, nem módosít
npm run db:sync-prices -- --only=gpu,ram   # csak a megadott táblák (case, cpu, cpu_cooler, fan, gpu, mobo, psu, ram, storage)
```

A script minden nem törölt (`deleted = false`) alkatrészre:

1. **Új ár:** rákeres az alkatrész nevére három webáruházban – [iPon](https://ipon.hu), [PCLand](https://pcland.hu), [Konzolvilág](https://www.konzolvilag.hu) –, és a releváns ajánlatok árait összevonva számol (komplett gépek, többdarabos csomagok nélkül). Ha a teljes névre nincs releváns találat, gyártónév nélkül is keres. Az Árukereső, az ÁrGép és az Alza Cloudflare-védelem miatt scriptből nem érhető el.
2. **Használt ár:** lekéri a [HardverApró](https://hardverapro.hu) *Hardver* kategóriájának hirdetéseit az alkatrész nevére („Keresem” és jegelt hirdetések nélkül). Ha a teljes névre nincs találat, gyártónév nélkül is keres (pl. `GeForce RTX 3060`), mert a HardverApró a kifejezés minden szavát megköveteli a címben.
3. **Szűr:**
   - csak azokat a találatokat tartja meg, amelyek címében szerepel a típusszám (pl. `5600X`, `3060`),
   - eldobja a más változatokat: ha a változatjelző (`Ti`, `Super`, `XT`, `Pro`, `Plus`, `Slim`, `Mini`, `RGB`…) csak a névben vagy csak a címben szerepel, az más termék (pl. `RTX 3060` ≠ `RTX 3060 Ti`, `980 Pro` ≠ `980`, `5600X` ≠ `5600XT`); a külön szóba írt végződés is számít (`5600 X` ≠ `5600`),
   - típusszám nélküli neveknél (pl. `Fractal Design Terra`) a bolti találat címében a gyártónévnek is szerepelnie kell (különben pl. a „Terra Mystica” társasjáték is egyezne),
   - RAM-nál a DDR-generációnak, a sebességnek és a kit-jellegnek is egyeznie kell (2x8GB kit ≠ 1x16GB modul),
   - eldobja a többdarabos csomagokat (`3db/cs`, `Value Pack`, `szett`),
   - eldobja a kizáró kulcsszavas hirdetéseket (`keresek`, `veszek`, `hibás`, `alkatrésznek`, `doboz`, `hűtőborda`, `sérült`, `törött`, `nem működik` stb.),
   - eldobja a kiugró árakat: az új ár a korábbi `new_price` 30–300%-a, a használt ár a `new_price` 20–110%-a közé kell essen (ha csak **egyetlen** használt hirdetés van, legfeljebb 90%-a – egy hirdetés könnyen félrevezető, pl. két terméket együtt árul), utána IQR-szűrés (Q1 − 1,5·IQR … Q3 + 1,5·IQR).
4. **Frissít:** a megmaradt árak **mediánját** 100 Ft-ra kerekítve írja a `new_price` / `used_price` mezőbe.
   - **Kifutott termékek:** ha boltban nincs új ár, de legalább 2 hirdetésből számolt használt ár a `new_price` 90%-a fölé megy (a régi új ár elavult), az új ár = használt ár / 0,75.
   - A használt ár legfeljebb az új ár 95%-a lehet (használt ne legyen drágább az újnál).
5. **Csoportos használt ár:** ha a konkrét típusra nincs használható hirdetés, hasonló alkatrészek csoportjából becsül (szett-hirdetések nélkül, a `new_price` 50–90%-a között – az alsó korlát azért kell, mert a csoport mediánja a prémium típusokat, pl. egy ROG STRIX ITX alaplapot, alulbecsülné):

   | Kategória | Csoport | Alcsoport (ha legalább 3 ár van benne) |
   | --- | --- | --- |
   | Alaplap | lapkakészlet (pl. minden B550) | formátum: ATX / Micro-ATX / Mini-ITX (a `B550M` / `B550I` utótagból is) |
   | RAM | DDR-generáció + összkapacitás (pl. DDR4 16GB; a 2x16GB kit nem 16GB) | – |
   | SSD/HDD | kapacitás + típus (pl. 1TB NVMe) | – |
   | Táp | teljesítmény (pl. 650W) | hatásfok (80+ Gold…) – **kötelező**, a noname tápok miatt |
   | Videókártya | sorozat (pl. RTX 3060, Ti nélkül) | – |

   Processzornál, háznál, hűtőnél és ventilátornál nincs csoportos becslés (ott a konkrét típus számít, vagy túl vegyes a kínálat).

A HardverApró-keresés az alkatrész-típus saját kategóriájában fut (`alaplap`, `processzor`, `videokartya`, `memoria`, `merevlemez_ssd`, `haz_tapegyseg`, `hutes`).

Ha egy alkatrészhez nincs használható találat, vagy a kérés hibára fut (pl. HTTP 403, időtúllépés), a **meglévő érték megmarad** – a script soha nem ír `NULL`-t. A kérések között alapértelmezetten 2,5 mp szünetet tart.

Opcionális környezeti változók:

| Változó | Alapérték | Leírás |
| --- | --- | --- |
| `SYNC_DELAY_MS` | `2500` | Várakozás két kérés között (ms) |
| `NEW_PRICE_SOURCES` | `iPon,PCLand,Konzolvilág` | Új ár forrásai vesszővel elválasztva (szűkítéshez) |
| `HARDVERAPRO_SEARCH_URL` | `https://hardverapro.hu/aprok/hardver/{cat}/keres.php?stext={q}&search_exac=0&search_title=1&__buying=0&noiced=1` | Használt ár keresési URL-sablonja (`{cat}` = kategória) |
| `HARDVERAPRO_SESSION_WAIT_MS` | `15000` | Várakozás, amíg a friss HardverApró munkamenet keresni enged |

> **HardverApró munkamenet:** a keresés csak érvényes munkamenet-sütikkel (`sid`, `vid`, az `auth.rios.hu`-n keresztül) működik, és egy friss munkamenet kb. 10–15 mp-ig a szűretlen hirdetéslistára irányít át. A script ezért kezeli a sütiket, és ilyenkor vár, majd újrapróbál. A szűretlen listát soha nem dolgozza fel. Emiatt az első alkatrésznél kb. 15 mp-es várakozás normális.
>
> **Új árak korlátai:** ha egy terméket egyik bolt sem tart (pl. kifutott típusok), és a használt piaci ár sem jelzi, hogy elavult, a `new_price` nem frissül, a seedben vagy kézzel megadott érték marad. A boltok HTML-szerkezete változhat; ha egy forrás tartósan `0/0` találatot ad, a `parseIpon` / `parsePcland` / `parseKonzolvilag` függvényt kell igazítani.

### Automatikus napi futtatás (GitHub Actions)

A [`.github/workflows/sync-prices.yml`](.github/workflows/sync-prices.yml) workflow minden nap 03:00 UTC-kor lefuttatja az árfrissítést, és az *Actions* fülről kézzel is indítható (*Run workflow*). A teljes katalógus frissítése a kérések közti udvarias szünetek miatt kb. 1–1,5 óra (a workflow időkorlátja 180 perc).

Beállítás: *Settings → Secrets and variables → Actions → New repository secret*
- Név: `DATABASE_URL`
- Érték: az éles/közös adatbázis kapcsolati URL-je (a GitHub szervereiről elérhetőnek kell lennie).

---

## Séma módosítása

1. Módosítsd a `src/db/schema.ts` fájlt (és ha kell, a `src/db/relations.ts`-t és a `database/schema.dbml`-t).
2. Generálj új migrációt:
   ```bash
   npm run db:generate
   ```
3. Nézd át a `drizzle/` mappában létrejött SQL-t, majd futtasd:
   ```bash
   npm run db:migrate
   ```
