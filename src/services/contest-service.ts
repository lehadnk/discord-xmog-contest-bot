import type {ParticipantRepository} from '../repositories/participant-repository';
import type {VoteRepository} from '../repositories/vote-repository';
import {AddParticipantResult} from '../dto/results/add-participant-result';
import {Participant} from '../models/participant';
import type {AddParticipantRequest} from '../dto/requests/add-participant-request';
import {VoteForParticipantResult} from '../dto/results/vote-for-participant-result';
import {Vote} from '../models/vote';
import type {VoteForParticipantRequest} from '../dto/requests/vote-for-participant-request';
import {DatabaseErrorCode, isDatabaseError} from '../exceptions/database-error';
import type {ContestSettings} from '../dto/contest-settings';
import {normalizeRealmName} from '../helpers/chat-message-helpers';
import {logger} from '../logger';

const SYSTEM_ERROR = 'Произошла системная ошибка, попробуйте позднее';
const CONTEST_OVER = 'Конкурс уже окончился. Увидимся в следующем году!';

export class ContestService {
    constructor(
        private readonly participantRepository: ParticipantRepository,
        private readonly votesRepository: VoteRepository,
        private readonly contestSettings: ContestSettings,
    ) {}

    async handleAddParticipantRequest(request: AddParticipantRequest): Promise<AddParticipantResult> {
        const {contestStartsAt, contestEndsAt} = this.contestSettings;

        if (request.participantDiscordCreatedAt.getTime() > contestStartsAt) {
            return new AddParticipantResult(
                false,
                'Пожалуйста, обратитесь к администраторам конкурса для добавления заявки',
            );
        }

        if (Date.now() < contestStartsAt) {
            return new AddParticipantResult(false, 'Прием заявок на конкурс еще не начался');
        }

        if (Date.now() > contestEndsAt) {
            return new AddParticipantResult(false, CONTEST_OVER);
        }

        const existing = await this.participantRepository.getParticipant(
            request.participantName,
            request.participantRealm,
        );
        if (existing) {
            return new AddParticipantResult(false, 'Вы уже зарегистрированы в конкурсе');
        }

        const participant = new Participant(
            null,
            request.participantName,
            request.participantRealm,
            normalizeRealmName(request.participantRealm),
            request.participantDiscordUserId,
            request.participantImageUrl,
        );

        try {
            await this.participantRepository.addParticipant(participant);
        } catch (error) {
            // The unique discordUserId constraint is what makes concurrent duplicate applications safe.
            if (isDatabaseError(error, DatabaseErrorCode.ConstraintViolation)) {
                return new AddParticipantResult(false, 'Вы уже участвуете в конкурсе');
            }
            logger.error('Unable to add participant', error);
            return new AddParticipantResult(false, SYSTEM_ERROR);
        }

        const result = new AddParticipantResult(true);
        result.newParticipantCharacterName = participant.name;
        result.newParticipantRealm = participant.realmNormalized;
        return result;
    }

    async handleVoteForParticipantRequest(request: VoteForParticipantRequest): Promise<VoteForParticipantResult> {
        const {votingStartsAt, contestEndsAt} = this.contestSettings;

        if (Date.now() < votingStartsAt) {
            const startsAt = new Date(votingStartsAt).toLocaleString('ru-RU', {timeZone: 'Europe/Moscow'});
            return new VoteForParticipantResult(
                false,
                `Голосование еще не началось. Прием голосов начнется ${startsAt} (МСК).`,
            );
        }

        if (Date.now() > contestEndsAt) {
            return new VoteForParticipantResult(false, CONTEST_OVER);
        }

        const participant = await this.participantRepository.getParticipant(
            request.characterName,
            request.characterRealm,
        );
        const participantId = participant?.id ?? null;
        if (participant === null || participantId === null) {
            return new VoteForParticipantResult(
                false,
                'Такой персонаж не участвует в конкурсе. Вы точно правильно указали его имя?',
            );
        }

        if (participant.discordUserId === request.voterDiscordId) {
            return new VoteForParticipantResult(false, 'Вы не можете голосовать за себя');
        }

        const vote = new Vote(
            null,
            request.voterDiscordId,
            participantId,
            request.voterDiscordName,
            request.voterCreatedAt,
        );
        const alreadyVoted = new VoteForParticipantResult(false, 'Вы уже голосовали за этого персонажа!');

        if (await this.votesRepository.isVoteExists(vote)) {
            return alreadyVoted;
        }

        try {
            await this.votesRepository.addVote(vote);
        } catch (error) {
            // Two simultaneous clicks pass the check above; the unique (participant, voter) index stops the second.
            if (isDatabaseError(error, DatabaseErrorCode.ConstraintViolation)) {
                return alreadyVoted;
            }
            logger.error('Unable to add vote', error);
            return new VoteForParticipantResult(false, SYSTEM_ERROR);
        }

        return new VoteForParticipantResult(true);
    }
}
