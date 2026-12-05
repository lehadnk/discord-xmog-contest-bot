import type {DbAdapter} from '../database/db-adapter';
import type {ParticipantVoter, RankedParticipant, ResultsRepository} from './results-repository';

/** Contest rule: a voter only counts after voting for at least this many different works. */
export const MIN_VOTES_PER_VOTER = 3;

export class DbResultsRepository implements ResultsRepository {
    constructor(private readonly db: DbAdapter) {}

    getRanking(): Promise<RankedParticipant[]> {
        return this.db.all<RankedParticipant>(
            `SELECT p.id, p.name, p.realm, p.imageUrl, COUNT(v.id) AS votes
             FROM participants p
             LEFT JOIN votes v
                    ON v.participant_id = p.id
                   AND v.voter_discord_id IN (
                        SELECT voter_discord_id FROM votes GROUP BY voter_discord_id HAVING COUNT(*) >= ?1
                   )
             WHERE p.isBanned = 0
             GROUP BY p.id
             ORDER BY votes DESC, p.id`,
            {1: MIN_VOTES_PER_VOTER},
        );
    }

    async getVoters(participantId: number): Promise<ParticipantVoter[]> {
        const rows = await this.db.all<{voter_discord_name: string; disqualified: number}>(
            `SELECT v.voter_discord_name,
                    CASE WHEN eligible.voter_discord_id IS NULL THEN 1 ELSE 0 END AS disqualified
             FROM votes v
             LEFT JOIN (
                  SELECT voter_discord_id FROM votes GROUP BY voter_discord_id HAVING COUNT(*) >= ?1
             ) eligible ON eligible.voter_discord_id = v.voter_discord_id
             WHERE v.participant_id = ?2
             ORDER BY disqualified, v.id`,
            {1: MIN_VOTES_PER_VOTER, 2: participantId},
        );
        return rows.map((row) => ({voterName: row.voter_discord_name, isDisqualified: row.disqualified === 1}));
    }
}
