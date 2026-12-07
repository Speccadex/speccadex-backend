/**
 * Idempotens seed script.
 *
 * Futtatás:  npm run db:seed
 *            npm run db:seed -- --reset-prices   (a meglévő alkatrészek árait is a seed értékeire állítja)
 *
 * Mit tölt be:
 *  - alkatrész-katalógus (seed-data/components.ts): ház, CPU, hűtő, ventilátor, GPU,
 *    alaplap, táp, RAM, háttértár – új és használt HUF-árral; ahol az utolsó
 *    árellenőrzés talált árat, ott a seed-data/prices.ts pillanatképe az irányadó,
 *  - közösségi mintaadat (seed-data/community.ts): felhasználók, összerakott gépek
 *    a hozzájuk tartozó ventilátor/RAM/háttértár sorokkal, posztok, kommentek.
 *
 * Idempotencia (többszöri futtatás sem okoz duplikációt vagy hibát):
 *  - felhasználó: username/email egyedi kulcs → ON CONFLICT DO NOTHING,
 *  - alkatrész: név alapján; ha már létezik, csak a hiányzó (NULL) mezőit tölti ki,
 *    a meglévő értékeket (pl. az árfrissítő árait) nem írja felül (kivéve --reset-prices),
 *  - build: (tulajdonos, cím) alapján; a kapcsolótábla-sorok csak új buildnél jönnek létre,
 *  - poszt: (szerző, cím), komment: (poszt, szerző, szöveg) alapján.
 *  - Minden egy tranzakcióban fut.
 */
import 'dotenv/config';
import { and, eq, getColumns, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import * as catalog from './seed-data/components';
import * as community from './seed-data/community';
import { priceSnapshot, type PriceSnapshotTable } from './seed-data/prices';

const RESET_PRICES = process.argv.includes('--reset-prices');

/**
 * A katalógus becsült árait felülírja az utolsó ellenőrzött árfrissítés eredményével
 * (seed-data/prices.ts), ahol arra az alkatrészre volt találat.
 */
function withSnapshotPrices<T extends { name: string; newPrice?: number | null; usedPrice?: number | null }>(
    table: PriceSnapshotTable,
    rows: T[],
): T[] {
    const prices = priceSnapshot.prices[table];
    return rows.map((row) => {
        const snap = prices[row.name];
        if (!snap) return row;
        return { ...row, newPrice: snap[0] ?? row.newPrice, usedPrice: snap[1] ?? row.usedPrice };
    });
}

type ComponentTable =
    | typeof schema.pcCase
    | typeof schema.cpu
    | typeof schema.cpuCooler
    | typeof schema.fan
    | typeof schema.gpu
    | typeof schema.mobo
    | typeof schema.psu
    | typeof schema.ram
    | typeof schema.storage;

/** Alkatrész-név → id, táblánként (a buildek ebből oldják fel a hivatkozásokat). */
type NameIndex = Map<string, number>;

async function main() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('A DATABASE_URL környezeti változó nincs beállítva (lásd .env).');
    }

    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzle({ client: pool });
    type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

    async function seedComponents<T extends ComponentTable>(
        tx: Tx,
        label: string,
        table: T,
        rows: T['$inferInsert'][],
    ): Promise<NameIndex> {
        const names = rows.map((r) => r.name);
        const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
        if (duplicates.length) throw new Error(`Duplikált név a(z) ${label} seed adatban: ${duplicates.join(', ')}`);

        const columns = getColumns(table as ComponentTable) as Record<string, unknown>;
        let inserted = 0;
        let completed = 0;

        for (const row of rows) {
            const existing = await tx
                .select({ id: table.id })
                .from(table as ComponentTable)
                .where(eq(table.name, row.name))
                .limit(1);

            if (existing.length === 0) {
                await tx.insert(table).values(row as never);
                inserted++;
                continue;
            }

            // Meglévő sor: a NULL mezőket pótoljuk (coalesce), a kitöltötteket nem írjuk felül.
            // --reset-prices esetén az árakat a seed értékeire állítjuk.
            const set: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(row)) {
                if (key === 'name' || value === null || value === undefined || !(key in columns)) continue;
                const isPrice = key === 'newPrice' || key === 'usedPrice';
                set[key] = RESET_PRICES && isPrice ? value : sql`coalesce(${columns[key]}, ${value})`;
            }
            if (Object.keys(set).length > 0) {
                await tx
                    .update(table as ComponentTable)
                    .set(set as never)
                    .where(eq(table.id, existing[0].id));
                completed++;
            }
        }

        const all = await tx.select({ id: table.id, name: table.name }).from(table as ComponentTable);
        console.log(`  ${label.padEnd(10)} ${inserted} új, ${completed} meglévő ellenőrizve/kiegészítve (összesen ${all.length})`);
        return new Map(all.map((r) => [r.name, r.id]));
    }

    try {
        await db.transaction(async (tx) => {
            // ---------------------------------------------------------------- felhasználók
            console.log('Felhasználók...');
            const userRows = [
                // Az eredeti teszt felhasználó (a pg_dump-ból) – nem valódi jelszó-hash.
                { username: 'testuser', email: 'test@example.com', passwordHash: 'hash123', role: 'user' },
                ...community.users.map((u) => ({ ...u, passwordHash: community.PLACEHOLDER_PASSWORD_HASH })),
            ];
            const insertedUsers = await tx
                .insert(schema.users)
                .values(userRows)
                .onConflictDoNothing()
                .returning({ id: schema.users.id });
            const userIds = new Map(
                (await tx.select({ id: schema.users.id, username: schema.users.username }).from(schema.users)).map(
                    (u) => [u.username, u.id],
                ),
            );
            console.log(`  users      ${insertedUsers.length} új (összesen ${userIds.size})`);

            // ---------------------------------------------------------------- alkatrészek
            console.log('Alkatrészek...');
            const idx = {
                case: await seedComponents(tx, 'case', schema.pcCase, withSnapshotPrices('cases', catalog.cases)),
                cpu: await seedComponents(tx, 'cpu', schema.cpu, withSnapshotPrices('cpus', catalog.cpus)),
                cpuCooler: await seedComponents(tx, 'cpu_cooler', schema.cpuCooler, withSnapshotPrices('cpuCoolers', catalog.cpuCoolers)),
                fan: await seedComponents(tx, 'fan', schema.fan, withSnapshotPrices('fans', catalog.fans)),
                gpu: await seedComponents(tx, 'gpu', schema.gpu, withSnapshotPrices('gpus', catalog.gpus)),
                mobo: await seedComponents(tx, 'mobo', schema.mobo, withSnapshotPrices('mobos', catalog.mobos)),
                psu: await seedComponents(tx, 'psu', schema.psu, withSnapshotPrices('psus', catalog.psus)),
                ram: await seedComponents(tx, 'ram', schema.ram, withSnapshotPrices('rams', catalog.rams)),
                storage: await seedComponents(tx, 'storage', schema.storage, withSnapshotPrices('storages', catalog.storages)),
            };

            const ref = (index: NameIndex, kind: string, name: string | undefined): number | null => {
                if (!name) return null;
                const id = index.get(name);
                if (id === undefined) throw new Error(`Ismeretlen ${kind} a mintaadatban: "${name}"`);
                return id;
            };
            const userId = (username: string): number => {
                const id = userIds.get(username);
                if (id === undefined) throw new Error(`Ismeretlen felhasználó a mintaadatban: "${username}"`);
                return id;
            };

            // ---------------------------------------------------------------- buildek
            console.log('Közösségi adatok...');
            let newBuilds = 0;
            const buildIds = new Map<string, number>(); // "owner|title" → id
            for (const b of community.builds) {
                const ownerId = userId(b.owner);
                const existing = await tx
                    .select({ id: schema.builds.id })
                    .from(schema.builds)
                    .where(and(eq(schema.builds.userId, ownerId), eq(schema.builds.title, b.title)))
                    .limit(1);
                if (existing.length) {
                    buildIds.set(`${b.owner}|${b.title}`, existing[0].id);
                    continue;
                }

                const [created] = await tx
                    .insert(schema.builds)
                    .values({
                        userId: ownerId,
                        title: b.title,
                        description: b.description,
                        isPublic: b.isPublic,
                        cpuId: ref(idx.cpu, 'CPU', b.cpu),
                        moboId: ref(idx.mobo, 'alaplap', b.mobo),
                        gpuId: ref(idx.gpu, 'GPU', b.gpu),
                        cpuCoolerId: ref(idx.cpuCooler, 'hűtő', b.cpuCooler),
                        caseId: ref(idx.case, 'ház', b.case),
                        psuId: ref(idx.psu, 'táp', b.psu),
                    })
                    .returning({ id: schema.builds.id });
                buildIds.set(`${b.owner}|${b.title}`, created.id);
                newBuilds++;

                // Kapcsolótáblák – csak új buildnél, így nem duplikálódnak.
                for (const [name, quantity] of b.rams ?? []) {
                    await tx.insert(schema.buildRams).values({ buildId: created.id, ramId: ref(idx.ram, 'RAM', name)!, quantity });
                }
                for (const [name, quantity] of b.storages ?? []) {
                    await tx
                        .insert(schema.buildStorages)
                        .values({ buildId: created.id, storageId: ref(idx.storage, 'háttértár', name)!, quantity });
                }
                for (const [name, quantity] of b.fans ?? []) {
                    await tx.insert(schema.buildFans).values({ buildId: created.id, fanId: ref(idx.fan, 'ventilátor', name)!, quantity });
                }
            }
            console.log(`  builds     ${newBuilds} új (mintaadat: ${community.builds.length})`);

            // ---------------------------------------------------------------- posztok
            let newPosts = 0;
            const postIds = new Map<string, number>(); // cím → id
            for (const post of community.posts) {
                const authorId = userId(post.author);
                const existing = await tx
                    .select({ id: schema.posts.id })
                    .from(schema.posts)
                    .where(and(eq(schema.posts.userId, authorId), eq(schema.posts.title, post.title)))
                    .limit(1);
                if (existing.length) {
                    postIds.set(post.title, existing[0].id);
                    continue;
                }
                let buildId: number | null = null;
                if (post.build) {
                    buildId = buildIds.get(`${post.author}|${post.build}`) ?? null;
                    if (buildId === null) throw new Error(`Ismeretlen build a poszthoz: "${post.build}"`);
                }
                const [created] = await tx
                    .insert(schema.posts)
                    .values({ userId: authorId, buildId, title: post.title, content: post.content })
                    .returning({ id: schema.posts.id });
                postIds.set(post.title, created.id);
                newPosts++;
            }
            console.log(`  posts      ${newPosts} új (mintaadat: ${community.posts.length})`);

            // ---------------------------------------------------------------- kommentek
            let newComments = 0;
            for (const c of community.comments) {
                const postId = postIds.get(c.post);
                if (postId === undefined) throw new Error(`Ismeretlen poszt a kommenthez: "${c.post}"`);
                const authorId = userId(c.author);
                const existing = await tx
                    .select({ id: schema.comments.id })
                    .from(schema.comments)
                    .where(
                        and(
                            eq(schema.comments.postId, postId),
                            eq(schema.comments.userId, authorId),
                            eq(schema.comments.content, c.content),
                        ),
                    )
                    .limit(1);
                if (existing.length) continue;
                await tx.insert(schema.comments).values({ postId, userId: authorId, content: c.content });
                newComments++;
            }
            console.log(`  comments   ${newComments} új (mintaadat: ${community.comments.length})`);
        });
        console.log('Seed kész.');
    } finally {
        await pool.end();
    }
}

main().catch((err) => {
    console.error('Seed hiba:', err);
    process.exit(1);
});
