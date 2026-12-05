import {Collection} from "discord.js";
import SyncParticipantMessages from "../../src/commands/sync-participant-messages";
import {Participant} from "../../src/models/participant";

const CHANNEL = process.env.CONTEST_CHANNEL_NAME;

const participants = [
    new Participant(1, 'Селанаар', 'Азурегос', 'азурегос', 'd1', 'http://img/1.png'),
    new Participant(2, 'Нейшира', 'Пиратская Бухта', 'пиратскаябухта', 'd2', 'http://img/2.png'),
];

function post(content: string, year = new Date().getFullYear(), embed = false) {
    const createdAt = new Date(`${year}-12-10T12:00:00Z`);
    return embed
        ? {embeds: [{description: content}], content: '', createdAt, id: String(Math.random())}
        : {embeds: [], content, createdAt, id: String(Math.random())};
}

function guild(id: string, posts: any[]) {
    const channel: any = {
        id: 'ch' + id,
        name: CHANNEL,
        type: 'GUILD_TEXT',
        send: vi.fn(async () => {}),
        messages: {fetch: vi.fn(async () => new Collection<string, any>(posts.map((p, i) => [String(i), p])))},
    };
    return {id, name: 'g' + id, channels: {cache: new Collection<string, any>([[channel.id, channel]])}, channel};
}

function command(guilds: any[]) {
    const cmd = new SyncParticipantMessages();
    cmd.participantRepository = {getAllParticipants: async () => participants} as any;
    cmd.discordClient = {guilds: {cache: new Collection<string, any>(guilds.map(g => [g.id, g]))}} as any;
    vi.spyOn(console, 'log').mockImplementation(() => {});
    return cmd;
}

describe('SyncParticipantMessages', () => {
    afterEach(() => vi.restoreAllMocks());

    it('posts only the participants that are missing in a server channel', async () => {
        const g = guild('1', [post('Селанаар - Азурегос', undefined, true)]);

        await command([g]).run([], null);

        expect(g.channel.send).toHaveBeenCalledTimes(1);
        const payload = (g.channel.send.mock.calls[0] as any)[0];
        expect(payload.embeds[0].toJSON().description).toBe('Нейшира - Пиратская Бухта');
        expect(payload.components[0].components[0].customId).toBe('VOTE__Нейшира__Пиратская Бухта');
    });

    it('recognises plain-text posts and realm spelling differences', async () => {
        const g = guild('1', [post('Селанаар - азурегос'), post('Нейшира - пиратская бухта')]);

        await command([g]).run([], null);

        expect(g.channel.send).not.toHaveBeenCalled();
    });

    it('ignores posts from previous years', async () => {
        const g = guild('1', [post('Селанаар - Азурегос', 2024), post('Нейшира - Пиратская Бухта', 2024)]);

        await command([g]).run([], null);

        expect(g.channel.send).toHaveBeenCalledTimes(2);
    });

    it('limits the sync to one channel when a channel id is given', async () => {
        const g1 = guild('1', []);
        const g2 = guild('2', []);

        await command([g1, g2]).run([], g2.channel.id);

        expect(g1.channel.send).not.toHaveBeenCalled();
        expect(g2.channel.send).toHaveBeenCalledTimes(2);
    });

    it('skips servers without the contest channel', async () => {
        const g = guild('1', []);
        const empty = {id: '2', name: 'g2', channels: {cache: new Collection<string, any>()}};

        await command([g, empty]).run([], null);

        expect(g.channel.send).toHaveBeenCalledTimes(2);
    });

    it('pages through channel history in blocks of 100', async () => {
        const first = Array.from({length: 100}, (_, i) => post(`Spam${i} - Realm`));
        const g = guild('1', []);
        g.channel.messages.fetch = vi.fn()
            .mockResolvedValueOnce(new Collection<string, any>(first.map((p, i) => [String(i), p])))
            .mockResolvedValueOnce(new Collection<string, any>([['x', post('Селанаар - Азурегос')], ['y', post('Нейшира - Пиратская Бухта')]]));

        await command([g]).run([], null);

        expect(g.channel.messages.fetch).toHaveBeenCalledTimes(2);
        expect((g.channel.messages.fetch.mock.calls[1] as any)[0]).toMatchObject({before: first[99].id});
        expect(g.channel.send).not.toHaveBeenCalled();
    });
});
