import {createTestDb} from '../helpers/db';
import {DbParticipantRepository} from '../../src/repositories/db-participant-repository';
import {DbVoteRepository} from '../../src/repositories/db-vote-repository';
import {ContestService} from '../../src/services/contest-service';
import {AddParticipantRequest} from '../../src/dto/requests/add-participant-request';
import {VoteForParticipantRequest} from '../../src/dto/requests/vote-for-participant-request';
import {ContestSettings} from '../../src/dto/contest-settings';

const {adapter} = await createTestDb();
const participantRepository = new DbParticipantRepository(adapter);
const votesRepository = new DbVoteRepository(adapter);
const time = Date.now();
const contestSettings = new ContestSettings(time - 1000, time + 3_600_000, time - 500);
const contestService = new ContestService(participantRepository, votesRepository, contestSettings);

describe('Test Participant Repository', () => {
    it('attempts to add new participant', async () => {
        const result = await contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Нейшира',
                'Азурегос',
                'http://google.com/123.jpg',
                '203465345326192353',
                new Date('2024-09-01'),
            ),
        );

        expect(result.isSuccess).toBe(true);
    });

    it('attempts to add the same participant again from another discord account', async () => {
        const result = await contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Нейшира',
                'Азурегос',
                'http://google.com/123.jpg',
                '138623940202949514',
                new Date('2024-09-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts to add the another character from same discord account', async () => {
        const result = await contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Нейшира',
                'Азурегос',
                'http://google.com/123.jpg',
                '203465345326192353',
                new Date('2024-09-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts to vote for existing participant', async () => {
        const result = await contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                '208939653426839552',
                'Нейшира',
                'Азурегос',
                'lehadnk',
                new Date('2020-01-01'),
            ),
        );

        expect(result.isSuccess).toBe(true);
    });

    it('attempts to vote for existing participant twice', async () => {
        const result = await contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                '208939653426839552',
                'Нейшира',
                'Азурегос',
                'lehadnk',
                new Date('2020-01-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts person to vote himself', async () => {
        const result = await contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                '203465345326192353',
                'Нейшира',
                'Азурегос',
                'lehadnk',
                new Date('2020-01-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts to race condition attack registration', async () => {
        const addParticipantResult1 = contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Таллиссия',
                'Азурегос',
                'http://google.com/123.jpg',
                '320553294329843929',
                new Date('2024-09-01'),
            ),
        );

        const addParticipantResult2 = contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Таллиссия',
                'Азурегос',
                'http://google.com/123.jpg',
                '320553294329843929',
                new Date('2024-09-01'),
            ),
        );

        expect((await addParticipantResult1).isSuccess !== (await addParticipantResult2).isSuccess).toBe(true);
    });

    it('attempts to race condition attack voting for existing participant', async () => {
        await contestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Нейши',
                'Азурегос',
                'http://google.com/123.jpg',
                '950191302893824532',
                new Date('2024-09-01'),
            ),
        );

        const voteResult1 = contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest('208939653426839552', 'Нейши', 'Азурегос', 'lehadnk', new Date('2020-01-01')),
        );
        const voteResult2 = contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest('208939653426839552', 'Нейши', 'Азурегос', 'lehadnk', new Date('2020-01-01')),
        );

        expect((await voteResult1).isSuccess !== (await voteResult2).isSuccess).toBe(true);
    });

    it('attempts to vote for non-existing participant', async () => {
        const result = await contestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                '208939653426839552',
                'Энмеркар',
                'Азурегос',
                'lehadnk',
                new Date('2020-01-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts to add participant before contest started', async () => {
        const notStartedContestSettings = new ContestSettings(time + 20000, time + 30000, time + 25000);
        const notStartedContestService = new ContestService(
            participantRepository,
            votesRepository,
            notStartedContestSettings,
        );

        const result = await notStartedContestService.handleAddParticipantRequest(
            new AddParticipantRequest(
                'Вульфер',
                'Азурегос',
                'http://google.com/123.jpg',
                '943428493289250329',
                new Date('2024-09-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });

    it('attempts to vote for participant before voting starts', async () => {
        const votingNotStartedContestSettings = new ContestSettings(time - 20000, time + 30000, time + 25000);
        const votingNotStartedContestService = new ContestService(
            participantRepository,
            votesRepository,
            votingNotStartedContestSettings,
        );

        const result = await votingNotStartedContestService.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                '326323265432253234',
                'Нейшира',
                'Азурегос',
                'lehadnk',
                new Date('2020-01-01'),
            ),
        );

        expect(result.isSuccess).toBe(false);
    });
});
import {DbParticipantRepository as PR2} from '../../src/repositories/db-participant-repository';
import {DbVoteRepository as VR2} from '../../src/repositories/db-vote-repository';

describe('ContestService: timeline', () => {
    const DAY = 86_400_000;

    async function fresh(settings: ContestSettings) {
        const {adapter} = await createTestDb();
        return new ContestService(new PR2(adapter), new VR2(adapter), settings);
    }

    const apply = (name = 'Нейшира', discordId = '1', createdAt = new Date('2020-01-01')) =>
        new AddParticipantRequest(name, 'Азурегос', 'http://x/1.jpg', discordId, createdAt);
    const vote = (voter = '2') =>
        new VoteForParticipantRequest(voter, 'Нейшира', 'Азурегос', 'voter', new Date('2020-01-01'));

    afterEach(() => vi.useRealTimers());

    it('follows the real 2026 schedule: closed -> applications -> voting -> finished', async () => {
        const start = Date.parse('2026-12-06T21:00:00+03:00');
        const voting = Date.parse('2026-12-20T21:00:00+03:00');
        const end = Date.parse('2026-12-27T23:59:59+03:00');
        const service = await fresh(new ContestSettings(start, end, voting));
        vi.useFakeTimers();

        vi.setSystemTime(start - 1000);
        expect((await service.handleAddParticipantRequest(apply())).isSuccess).toBe(false);

        vi.setSystemTime(start + 1000);
        expect((await service.handleAddParticipantRequest(apply())).isSuccess).toBe(true);

        // voting is not open yet during the application phase
        vi.setSystemTime(voting - 1000);
        const early = await service.handleVoteForParticipantRequest(vote());
        expect(early.isSuccess).toBe(false);
        expect(early.messageResponse).toContain('Голосование еще не началось');
        expect(early.messageResponse).toContain('(МСК)');
        expect(early.messageResponse).not.toContain('блокиров');

        vi.setSystemTime(voting + 1000);
        expect((await service.handleVoteForParticipantRequest(vote())).isSuccess).toBe(true);

        // late applications are still accepted while voting is running
        expect((await service.handleAddParticipantRequest(apply('Опоздавший', '3'))).isSuccess).toBe(true);

        vi.setSystemTime(end + 1000);
        expect((await service.handleVoteForParticipantRequest(vote('4'))).isSuccess).toBe(false);
        expect((await service.handleAddParticipantRequest(apply('Слишкомпоздно', '5'))).isSuccess).toBe(false);
    });

    it('sends accounts created after the contest started to the administrators', async () => {
        const now = Date.now();
        const service = await fresh(new ContestSettings(now - DAY, now + DAY, now - 1000));

        const result = await service.handleAddParticipantRequest(apply('Нейшира', '1', new Date(now)));

        expect(result.isSuccess).toBe(false);
        expect(result.messageResponse).toContain('администратор');
    });

    it('matches the voted realm regardless of case and spaces', async () => {
        const now = Date.now();
        const service = await fresh(new ContestSettings(now - DAY, now + DAY, now - 1000));
        await service.handleAddParticipantRequest(
            new AddParticipantRequest('Нейшира', 'Пиратская Бухта', 'http://x', '1', new Date('2020-01-01')),
        );

        const result = await service.handleVoteForParticipantRequest(
            new VoteForParticipantRequest('2', 'Нейшира', 'пиратская бухта', 'voter', new Date('2020-01-01')),
        );

        expect(result.isSuccess).toBe(true);
    });
});
