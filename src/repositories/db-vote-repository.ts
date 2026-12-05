import {VoteRepository} from "./vote-repository";
import {Vote} from "../models/vote";
import {DatabaseError, DatabaseErrorCode} from "../exceptions/database-error";
import {DbAdapter} from "../database/db-adapter";

export class DbVoteRepository implements VoteRepository {
    private db: DbAdapter;

    constructor(db: DbAdapter) {
        this.db = db;
    }

    addVote(vote: Vote): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.db.run(
                "INSERT INTO votes(participant_id, voter_discord_id, voter_discord_name, voter_created_at) VALUES (?1, ?2, ?3, ?4);",
                {
                    1: vote.participantId,
                    2: vote.voterDiscordId,
                    3: vote.voterDiscordName,
                    4: vote.voterCreatedAt
                }
            ).then(result => {
                resolve();
            }).catch(reason => reject(reason));
        });
    }

    isVoteExists(vote: Vote): Promise<boolean> {
        return new Promise<boolean>(resolve => {
            this.db.value(
                "SELECT count(id) FROM votes WHERE participant_id = ?1 AND voter_discord_id = ?2",
                {
                    1: vote.participantId,
                    2: vote.voterDiscordId,
                }
            ).then(result => {
                resolve(parseInt(result) > 0);
            })
        });
    }
}