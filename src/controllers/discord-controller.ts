import type {ContestService} from '../services/contest-service';
import type {ImgurService} from '../services/imgur-service';
import type {Command} from '../commands/command';
import type {DiscordMessage} from '../dto/discord-message';
import {DiscordControllerResponse} from '../dto/discord-controller-response';
import {AddParticipantRequest} from '../dto/requests/add-participant-request';
import {VoteForParticipantRequest} from '../dto/requests/vote-for-participant-request';
import {validateAddParticipantMessage} from '../validators/add-participant-message-validator';
import {validateVoteForParticipantMessage} from '../validators/vote-for-participant-message-validator';
import {logger} from '../logger';

const GENERIC_FAILURE = 'С ботом происходит что-то очень нехорошее, попробуйте позднее :(';
const VOTE_COMMAND = '/vote';
const SYNC_COMMAND = '!sync';

export interface DiscordControllerDependencies {
    contestService: ContestService;
    imgurService: ImgurService;
    /** Runs the `!sync` command for announcers. */
    syncCommand: Command;
    /** Discord user ids allowed to announce and to run `!sync`. */
    announcerIds: readonly string[];
    maxImageSizeMb: number;
}

export class DiscordController {
    constructor(private readonly deps: DiscordControllerDependencies) {}

    async dispatch(msg: DiscordMessage): Promise<DiscordControllerResponse> {
        if (this.deps.announcerIds.includes(msg.authorId)) {
            if (msg.message !== SYNC_COMMAND) {
                // Announcements are mirrored to every server as they are.
                return new DiscordControllerResponse(null, msg, false);
            }

            // Syncing walks the whole channel history, so it runs in the background; the command message is removed.
            this.deps.syncCommand.run([], msg.channelId).catch((error: unknown) => {
                logger.error('!sync failed', error);
            });
        } else if (msg.attachedImages.length > 0) {
            return this.handleAddParticipantRequest(msg);
        } else if (msg.message.startsWith(VOTE_COMMAND)) {
            return this.handleVoteForParticipantMessage(msg);
        }

        // Anything else in the contest channel is noise: remove it silently.
        return new DiscordControllerResponse(null, null, true);
    }

    async handleVoteForParticipantRequest(voteRequest: VoteForParticipantRequest): Promise<DiscordControllerResponse> {
        try {
            const result = await this.deps.contestService.handleVoteForParticipantRequest(voteRequest);
            return new DiscordControllerResponse(
                result.isSuccess ? 'Ваш голос учтен!' : (result.messageResponse ?? null),
            );
        } catch (error) {
            logger.error('Vote failed', error);
            return new DiscordControllerResponse(GENERIC_FAILURE);
        }
    }

    handleVoteForParticipantMessage(msg: DiscordMessage): Promise<DiscordControllerResponse> {
        const validation = validateVoteForParticipantMessage(msg);
        if (!validation.isValid) {
            return Promise.resolve(new DiscordControllerResponse(validation.errorMessage));
        }

        return this.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                msg.authorId,
                validation.fields.characterName,
                validation.fields.characterRealm,
                msg.authorName,
                msg.authorCreatedAt,
            ),
        );
    }

    private async handleAddParticipantRequest(msg: DiscordMessage): Promise<DiscordControllerResponse> {
        const validation = validateAddParticipantMessage(msg, this.deps.maxImageSizeMb);
        if (!validation.isValid) {
            return new DiscordControllerResponse(validation.errorMessage);
        }

        try {
            const {characterName, characterRealm, embedImageUrl, authorDiscordId} = validation.fields;
            const imagePermalink = await this.deps.imgurService.uploadImageToImgur(embedImageUrl);
            const request = new AddParticipantRequest(
                characterName,
                characterRealm,
                imagePermalink ?? embedImageUrl,
                authorDiscordId,
                msg.authorCreatedAt,
            );

            const result = await this.deps.contestService.handleAddParticipantRequest(request);
            if (!result.isSuccess) {
                return new DiscordControllerResponse(result.messageResponse ?? null);
            }

            // The original is replaced by the bot's own post (embed + vote button) on every server.
            const response = new DiscordControllerResponse(null, msg, true);
            response.metadata.newParticipantCharacterName = result.newParticipantCharacterName;
            response.metadata.newParticipantRealm = result.newParticipantRealm;
            response.metadata.imageUrl = request.participantImageUrl;
            return response;
        } catch (error) {
            logger.error('Participant registration failed', error);
            return new DiscordControllerResponse(GENERIC_FAILURE);
        }
    }
}
