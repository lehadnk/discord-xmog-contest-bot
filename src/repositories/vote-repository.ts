import type {Vote} from '../models/vote';

export interface VoteRepository {
    addVote(vote: Vote): Promise<void>;
    isVoteExists(vote: Vote): Promise<boolean>;
}
