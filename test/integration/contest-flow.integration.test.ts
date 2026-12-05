import {mkdtempSync, rmSync} from "fs";
import {tmpdir} from "os";
import {join} from "path";
import {createServer, Server} from "http";
import {AddressInfo} from "net";
import {Database} from "sqlite3";
import {SqliteDbAdapter} from "../../src/database/sqlite-db-adapter";
import {DbParticipantRepository} from "../../src/repositories/db-participant-repository";
import {DbVoteRepository} from "../../src/repositories/db-vote-repository";
import {ContestService} from "../../src/services/contest-service";
import {ContestSettings} from "../../src/dto/contest-settings";
import {DiscordController} from "../../src/controllers/discord-controller";
import {ImgurService} from "../../src/services/imgur-service";
import SiteService from "../../src/services/site-service";
import {ImgurMock, IMGUR_FAKE_LINK, IMGUR_TEST_CLIENT_ID} from "../helpers/imgurMock";
import {image, makeMessage} from "../helpers/factories";

/**
 * Whole pipeline as production wires it (run.ts + site.ts):
 *   Discord message -> DiscordController -> ImgurService --HTTP--> WireMock container
 *                   -> ContestService -> SQLite *file* -> SiteService HTTP API
 */
let imgur: ImgurMock;
let tmp: string;
let controller: DiscordController;
let api: Server;
let apiUrl: string;
let adapter: SqliteDbAdapter;

async function freePort(): Promise<number> {
    return new Promise(resolve => {
        const s = createServer().listen(0, () => {
            const port = (s.address() as AddressInfo).port;
            s.close(() => resolve(port));
        });
    });
}

const get = async (path: string) => {
    const res = await fetch(apiUrl + path);
    return {status: res.status, body: res.status === 200 ? await res.json() as any : null};
};

const apply = (n: number, name: string, realm = 'Азурегос', imageUrl = `http://cdn/${name}.png`) =>
    controller.dispatch(makeMessage({authorId: `applicant-${n}`, message: `${name} - ${realm}`, images: [image(1000, imageUrl)]}));

const vote = (voter: string, ...targets: string[]) =>
    Promise.all(targets.map(t => controller.dispatch(makeMessage({authorId: voter, authorName: voter, message: `/vote ${t} - Азурегос`}))));

beforeAll(async () => {
    imgur = await ImgurMock.start();
    tmp = mkdtempSync(join(tmpdir(), 'xmog-it-'));

    adapter = new SqliteDbAdapter(new Database(join(tmp, 'prod-db.db3')));
    const now = Date.now();
    const settings = new ContestSettings(now - 10_000, now + 3_600_000, now - 5_000);
    const service = new ContestService(new DbParticipantRepository(adapter), new DbVoteRepository(adapter), settings);
    controller = new DiscordController(
        service, ['announcer-1'],
        new ImgurService(IMGUR_TEST_CLIENT_ID, imgur.url),
        {run: async () => {}} as any,
    );

    const port = await freePort();
    process.env.API_PORT = String(port);
    process.env.IS_VOTES_PUBLIC = 'true';
    api = await new SiteService(adapter).start();
    apiUrl = `http://127.0.0.1:${port}`;
}, 180_000);

afterAll(async () => {
    api?.close();
    await imgur?.stop();
    if (tmp) rmSync(tmp, {recursive: true, force: true});
    delete process.env.API_PORT;
    delete process.env.IS_VOTES_PUBLIC;
});

describe('contest end-to-end', () => {
    it('stores the imgur link of an application and serves it through the API', async () => {
        const result = await apply(1, 'Alpha');
        expect(result.metadata.imageUrl).toBe(IMGUR_FAKE_LINK);

        const uploads = await imgur.receivedUploads();
        expect(uploads.map(u => u.body.image)).toContain('http://cdn/Alpha.png');

        const {body} = await get('/participants');
        expect(body.data.find((p: any) => p.name === 'Alpha').imageUrl).toBe(IMGUR_FAKE_LINK);
    });

    it('keeps the original discord url when imgur is rate limiting', async () => {
        await apply(2, 'Bravo', 'Азурегос', 'http://cdn/rate-limited.png');

        const {body} = await get('/participants');
        expect(body.data.find((p: any) => p.name === 'Bravo').imageUrl).toBe('http://cdn/rate-limited.png');
    });

    it('refuses duplicate applications at the database level too', async () => {
        const again = await apply(1, 'AlphaTwo');
        expect(again.syncMessageData).toBeNull();
        expect(again.responseMessage).toEqual(expect.any(String));

        const {body} = await get('/participants');
        expect(body.data.map((p: any) => p.name)).not.toContain('AlphaTwo');
    });

    describe('scoring (a voter counts only if they voted for at least 3 different works)', () => {
        beforeAll(async () => {
            await apply(3, 'Charlie');
            await apply(4, 'Delta');
            // 5 valid voters
            await vote('v1', 'Alpha', 'Bravo', 'Charlie');
            await vote('v2', 'Alpha', 'Bravo', 'Charlie');
            await vote('v3', 'Alpha', 'Bravo', 'Delta');
            await vote('v6', 'Alpha', 'Charlie', 'Delta');
            await vote('v7', 'Alpha', 'Bravo', 'Charlie');
            // voters that did not reach 3 votes
            await vote('v4', 'Alpha', 'Bravo');
            await vote('v5', 'Alpha');
        });

        it('ignores the votes of people who voted for fewer than 3 works', async () => {
            const {body} = await get('/participants');
            const votes = Object.fromEntries(body.data.map((p: any) => [p.name, p.votes]));

            expect(votes).toEqual({Alpha: 5, Bravo: 4, Charlie: 4, Delta: 2});
        });

        it('sorts participants by effective votes', async () => {
            const {body} = await get('/participants');
            const names = body.data.map((p: any) => p.name);

            expect(names[0]).toBe('Alpha');
            expect(names[names.length - 1]).toBe('Delta');
        });

        it('flags disqualified voters in the participant details', async () => {
            const {body: all} = await get('/participants');
            const alpha = all.data.find((p: any) => p.name === 'Alpha');

            const {body} = await get(`/participant/${alpha.id}`);
            const flags = Object.fromEntries(body.data.map((v: any) => [v.voter_discord_name, v.disqualified]));

            expect(flags).toEqual({v1: 0, v2: 0, v3: 0, v6: 0, v7: 0, v4: 1, v5: 1});
        });

        it('counts a voter as soon as they reach the 3rd vote', async () => {
            await vote('v4', 'Charlie'); // v4: Alpha, Bravo, Charlie

            const {body} = await get('/participants');
            const votes = Object.fromEntries(body.data.map((p: any) => [p.name, p.votes]));

            expect(votes).toEqual({Alpha: 6, Bravo: 5, Charlie: 5, Delta: 2});
        });

        it('does not let a participant vote for themselves or twice for the same work', async () => {
            const [self] = await vote('applicant-3', 'Charlie');
            const [first] = await vote('v8', 'Delta');
            const [second] = await vote('v8', 'Delta');

            expect(self.responseMessage).toBe('Вы не можете голосовать за себя');
            expect(first.responseMessage).toBe('Ваш голос учтен!');
            expect(second.responseMessage).toBe('Вы уже голосовали за этого персонажа!');
        });
    });

    describe('moderation and privacy', () => {
        it('hides banned participants', async () => {
            await adapter.run("UPDATE participants SET isBanned = 1 WHERE name = 'Delta'");

            const {body} = await get('/participants');

            expect(body.data.map((p: any) => p.name)).not.toContain('Delta');
        });

        it('hides vote counts and details unless IS_VOTES_PUBLIC=true', async () => {
            process.env.IS_VOTES_PUBLIC = 'false';
            try {
                const {body} = await get('/participants');
                expect(body.data.every((p: any) => p.votes === null)).toBe(true);
                expect((await get('/participant/1')).status).toBe(400);
            } finally {
                process.env.IS_VOTES_PUBLIC = 'true';
            }
        });
    });
});
