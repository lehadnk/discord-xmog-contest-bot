export class ContestSettings {
    constructor(
        readonly contestStartsAt: number,
        readonly contestEndsAt: number,
        readonly votingStartsAt: number,
    ) {
        if (contestStartsAt > contestEndsAt) {
            throw new Error('Contest start time cannot be greater than contest end time');
        }

        if (votingStartsAt > contestEndsAt) {
            throw new Error('Voting start time cannot be greater than contest end time');
        }
    }
}
