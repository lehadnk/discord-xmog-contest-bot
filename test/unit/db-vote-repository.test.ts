import {createTestDb} from '../helpers/db';
import {DbVoteRepository} from '../../src/repositories/db-vote-repository';
import {DbParticipantRepository} from '../../src/repositories/db-participant-repository';
import {Participant} from '../../src/models/participant';
import {DatabaseErrorCode} from '../../src/exceptions/database-error';
import {Vote} from '../../src/models/vote';

const {adapter} = await createTestDb();
const votes = new DbVoteRepository(adapter);
const participants = new DbParticipantRepository(adapter);

describe('DbVoteRepository', () => {
    beforeAll(async () => {
        await participants.addParticipant(new Participant(null, 'Name', 'Realm', 'realm', '1', 'http://x/1.jpg'));
    });

    it('reports a missing vote', async () => {
        expect(await votes.isVoteExists(new Vote(null, '100', 1, 'voter', new Date('2020-01-01')))).toBe(false);
    });

    it('stores a vote and then finds it', async () => {
        const vote = new Vote(null, '100', 1, 'voter', new Date(1500000000000));
        await votes.addVote(vote);
        expect(await votes.isVoteExists(vote)).toBe(true);
    });

    it('does not mix up voters', async () => {
        expect(await votes.isVoteExists(new Vote(null, '200', 1, 'other', new Date('2020-01-01')))).toBe(false);
    });

    it('rejects a duplicate vote with a constraint error', async () => {
        await expect(votes.addVote(new Vote(null, '100', 1, 'voter', new Date('2020-01-01')))).rejects.toMatchObject({
            code: DatabaseErrorCode.ConstraintViolation,
        });
    });
});
