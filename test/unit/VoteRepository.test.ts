import {createTestDb} from "../helpers/db";
import {VoteRepository} from "../../src/Repositories/VoteRepository";
import {ParticipantRepository} from "../../src/Repositories/ParticipantRepository";
import {Participant} from "../../src/Models/Participant";
import {Vote} from "../../src/Models/Vote";

const {adapter} = await createTestDb();
const votes = new VoteRepository(adapter);
const participants = new ParticipantRepository(adapter);

describe('VoteRepository', () => {
    beforeAll(async () => {
        await participants.addParticipant(new Participant(null, 'Name', 'Realm', 'realm', '1', 'http://x/1.jpg'));
    });

    it('reports a missing vote', async () => {
        expect(await votes.isVoteExists(new Vote(null, '100', 1, 'voter', ''))).toBe(false);
    });

    it('stores a vote and then finds it', async () => {
        const vote = new Vote(null, '100', 1, 'voter', '1500000000000');
        await votes.addVote(vote);
        expect(await votes.isVoteExists(vote)).toBe(true);
    });

    it('does not mix up voters', async () => {
        expect(await votes.isVoteExists(new Vote(null, '200', 1, 'other', ''))).toBe(false);
    });

    it('rejects a duplicate vote with a constraint error', async () => {
        await expect(votes.addVote(new Vote(null, '100', 1, 'voter', ''))).rejects.toMatchObject({code: 0});
    });
});
