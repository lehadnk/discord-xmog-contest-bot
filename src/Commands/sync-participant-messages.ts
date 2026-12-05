import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    EmbedBuilder,
    type Client,
    type Collection,
    type Message,
    type TextChannel,
} from 'discord.js';
import type {Command} from './command';
import type {Participant} from '../models/participant';
import type {ParticipantRepository} from '../repositories/participant-repository';
import {getClassColor, normalizeRealmName} from '../helpers/chat-message-helpers';
import {logger} from '../logger';

const PAGE_SIZE = 100;

export interface SyncParticipantMessagesDependencies {
    participantRepository: ParticipantRepository;
    discordClient: Client;
    channelName: string;
}

/** Re-posts every participant that is missing from the contest channel of a server (e.g. a newly added server). */
export class SyncParticipantMessages implements Command {
    readonly name = 'sync-messages';

    constructor(private readonly deps: SyncParticipantMessagesDependencies) {}

    async run(_args: readonly string[], channelId?: string | null): Promise<void> {
        const participants = await this.deps.participantRepository.getAllParticipants();

        for (const guild of this.deps.discordClient.guilds.cache.values()) {
            const channel = guild.channels.cache.find(
                (c): c is TextChannel => c.name === this.deps.channelName && c.type === ChannelType.GuildText,
            );
            if (!channel) {
                logger.info(`Channel ${this.deps.channelName} not found in ${guild.name}`);
                continue;
            }

            if (channelId && channel.id !== channelId) {
                continue;
            }

            logger.info(`Reading ${guild.name} (${guild.id}) messages...`);
            const posts = await this.fetchPostsOfThisYear(channel);

            for (const participant of participants) {
                const isPosted = posts.some((post) => this.isParticipantPost(post, participant));
                if (!isPosted) {
                    logger.info(`${participant.name} - ${participant.realm} is not synced with ${guild.id}`);
                    await this.postParticipant(participant, guild.id, channel);
                }
            }
        }
    }

    private async fetchPostsOfThisYear(channel: TextChannel): Promise<Message[]> {
        const posts: Message[] = [];
        let before: string | undefined;

        for (;;) {
            const page: Collection<string, Message> = await channel.messages.fetch(
                before ? {limit: PAGE_SIZE, before} : {limit: PAGE_SIZE},
            );
            posts.push(...page.values());
            const last = page.last();
            if (page.size < PAGE_SIZE || !last) {
                break;
            }
            before = last.id;
        }

        // The channel keeps previous contests' posts: only this year's count.
        const year = new Date().getFullYear();
        return posts.filter((post) => post.createdAt.getFullYear() === year);
    }

    private isParticipantPost(post: Message, participant: Participant): boolean {
        const text = post.embeds[0] ? post.embeds[0].description : post.content;
        const firstLine = (text ?? '').split('\n')[0] ?? '';
        const characterFields = firstLine.split('-');
        if (characterFields.length !== 2) {
            return false;
        }

        const name = (characterFields[0] ?? '').trim();
        const realm = (characterFields[1] ?? '').trim();
        return name === participant.name && normalizeRealmName(realm) === normalizeRealmName(participant.realm);
    }

    private async postParticipant(participant: Participant, guildId: string, channel: TextChannel): Promise<void> {
        const embed = new EmbedBuilder()
            .setDescription(`${participant.name} - ${participant.realm}`)
            .setColor(getClassColor(guildId))
            .setImage(participant.imageUrl);

        const voteButton = new ButtonBuilder()
            .setCustomId(`VOTE__${participant.name}__${participant.realm}`)
            .setLabel('Голосовать')
            .setStyle(ButtonStyle.Primary);

        try {
            await channel.send({
                embeds: [embed],
                components: [new ActionRowBuilder<ButtonBuilder>().addComponents(voteButton)],
            });
        } catch (error) {
            logger.error(`Unable to sync message to ${guildId}`, error);
        }
    }
}
