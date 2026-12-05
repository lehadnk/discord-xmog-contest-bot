import type {Vote} from '../models/vote';
import type {VoteRepository} from './vote-repository';
import type {DbAdapter} from '../database/db-adapter';

export class DbVoteRepository implements VoteRepository {
    constructor(private readonly db: DbAdapter) {}

    addVote(vote: Vote): Promise<void> {
        return this.db.run(
            'INSERT INTO votes(participant_id, voter_discord_id, voter_discord_name, voter_created_at) VALUES (?1, ?2, ?3, ?4)',
            {
                1: vote.participantId,
                2: vote.voterDiscordId,
                3: vote.voterDiscordName,
                4: vote.voterCreatedAt,
            },
        );
    }

    async isVoteExists(vote: Vote): Promise<boolean> {
        const count = await this.db.value<number>(
            'SELECT count(id) FROM votes WHERE participant_id = ?1 AND voter_discord_id = ?2',
            {1: vote.participantId, 2: vote.voterDiscordId},
        );
        return count > 0;
    }
}
