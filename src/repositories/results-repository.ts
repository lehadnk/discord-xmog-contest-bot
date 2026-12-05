export interface RankedParticipant {
    readonly id: number;
    readonly name: string;
    readonly realm: string;
    readonly imageUrl: string;
    /** Votes of voters who reached the minimum number of different works. */
    readonly votes: number;
}

export interface ParticipantVoter {
    readonly voterName: string;
    /** True when the voter did not vote for enough different works, so the vote is not counted. */
    readonly isDisqualified: boolean;
}

/** Read model behind the results website. */
export interface ResultsRepository {
    getRanking(): Promise<RankedParticipant[]>;
    getVoters(participantId: number): Promise<ParticipantVoter[]>;
}
