// Demo seed: fills db/prod-db.db3 with fake participants & votes (no Discord needed)
import {Database} from "sqlite3";
import {SqliteDbAdapter} from "./src/SqliteDbAdapter";
import SiteService from "./src/SiteService";

(async () => {
    const adapter = new SqliteDbAdapter(new Database('./db/prod-db.db3'));
    // reuse the schema creation from SiteService
    await (new SiteService(adapter) as any).initDb();
    await adapter.run("DELETE FROM votes");
    await adapter.run("DELETE FROM participants");
    const names = ["Arthas","Jaina","Thrall","Sylvanas","Illidan","Tyrande","Varian","Anduin","Garrosh","Malfurion"];
    const realms = ["Гордунни","Свежеватель Душ","Ясеневый лес"];
    for (let i = 0; i < names.length; i++) {
        await adapter.run("INSERT INTO participants (name, realm, realmNormalized, imageUrl, discordUserId) VALUES (?1,?2,?3,?4,?5)",
            {1: names[i], 2: realms[i % 3], 3: realms[i % 3].toLowerCase(), 4: `https://picsum.photos/seed/xmog${i}/600/400`, 5: `u${i}`});
        for (let v = 0; v < (10 - i) * 2; v++) {
            await adapter.run("INSERT INTO votes (participant_id, voter_discord_id, voter_discord_name, voter_created_at) VALUES (?1,?2,?3,?4)",
                {1: i + 1, 2: `voter${v}`, 3: `Voter${v}`, 4: "1500000000000"});
        }
    }
    console.log("seeded");
    process.exit(0);
})();
