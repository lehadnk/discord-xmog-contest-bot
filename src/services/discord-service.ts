import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    Events,
    MessageFlags,
    type Client,
    type Interaction,
    type Message,
} from 'discord.js';
import type {DiscordController} from '../controllers/discord-controller';
import {DiscordAttachment} from '../dto/discord-attachment';
import {DiscordMessage} from '../dto/discord-message';
import type {DiscordControllerResponse} from '../dto/discord-controller-response';
import {VoteForParticipantRequest} from '../dto/requests/vote-for-participant-request';
import {getClassColor, getMsgAuthorName} from '../helpers/chat-message-helpers';
import {logger} from '../logger';

const VOTE_BUTTON_PREFIX = 'VOTE__';
const IMAGE_FILE = /\.(jpe?g|gif|png)$/i;

export interface DiscordServiceOptions {
    controller: DiscordController;
    client: Client;
    token: string;
    contestChannelName: string;
    /** How long bot replies and removed originals stay in the channel. */
    messageLifeTimeMs: number;
}

export class DiscordService {
    constructor(private readonly options: DiscordServiceOptions) {
        const {client} = options;
        client.on(Events.InteractionCreate, (interaction) => {
            this.onInteraction(interaction).catch((error: unknown) => {
                logger.error('Interaction handler failed', error);
            });
        });
        client.on(Events.MessageCreate, (message) => {
            this.onMessage(message).catch((error: unknown) => {
                logger.error('Message handler failed', error);
            });
        });
    }

    async start(): Promise<void> {
        await this.options.client.login(this.options.token);
        logger.info('Bot is up!');
    }

    private async onInteraction(interaction: Interaction): Promise<void> {
        if (!interaction.isButton()) {
            return;
        }

        const reply = (content: string) => interaction.reply({content, flags: MessageFlags.Ephemeral});

        if (!interaction.customId.startsWith(VOTE_BUTTON_PREFIX)) {
            await reply('Ошибка');
            return;
        }

        const [, characterName = '', characterRealm = ''] = interaction.customId.split('__');
        const result = await this.options.controller.handleVoteForParticipantRequest(
            new VoteForParticipantRequest(
                interaction.user.id,
                characterName,
                characterRealm,
                interaction.user.username,
                interaction.user.createdAt,
            ),
        );

        if (result.responseMessage) {
            await reply(result.responseMessage);
        }
    }

    private async onMessage(msg: Message): Promise<void> {
        const {channel, guild} = msg;
        if (!guild || !('name' in channel) || channel.name !== this.options.contestChannelName || msg.author.bot) {
            return;
        }

        const images = [...msg.attachments.values()]
            .filter((attachment) => IMAGE_FILE.test(attachment.name))
            .map((attachment) => new DiscordAttachment(attachment.url, attachment.size));

        const result = await this.options.controller.dispatch(
            new DiscordMessage(
                msg.author.id,
                msg.author.createdAt,
                getMsgAuthorName(msg),
                guild.id,
                channel.id,
                msg.content,
                images,
            ),
        );

        if (result.syncMessageData) {
            await this.syncMessage(msg, result);
        }

        if (result.removeOriginalMessage) {
            this.deleteLater(msg);
        }

        if (result.responseMessage && channel.isSendable()) {
            const reply = await channel.send(result.responseMessage);
            this.deleteLater(reply);
        }
    }

    private deleteLater(msg: Message): void {
        setTimeout(() => {
            msg.delete().catch((error: unknown) => {
                logger.error(`Unable to delete message ${msg.id}`, error);
            });
        }, this.options.messageLifeTimeMs);
    }

    /** Mirrors the message to the contest channel of every other server (and this one if the original is removed). */
    private async syncMessage(msg: Message, response: DiscordControllerResponse): Promise<void> {
        const embed = new EmbedBuilder()
            .setAuthor({name: getMsgAuthorName(msg), iconURL: msg.author.displayAvatarURL()})
            .setDescription(msg.content || null)
            .setColor(getClassColor(msg.guild?.id ?? ''));

        const attachment = msg.attachments.first();
        if (attachment) {
            embed.setImage(response.metadata.imageUrl ?? attachment.url);
        }

        const {newParticipantCharacterName: name, newParticipantRealm: realm} = response.metadata;
        const components = name
            ? [
                  new ActionRowBuilder<ButtonBuilder>().addComponents(
                      new ButtonBuilder()
                          .setCustomId(`${VOTE_BUTTON_PREFIX}${name}__${realm ?? ''}`)
                          .setLabel('Голосовать')
                          .setStyle(ButtonStyle.Primary),
                  ),
              ]
            : [];

        const sends = [...this.options.client.guilds.cache.values()]
            .filter((guild) => guild.id !== msg.guild?.id || response.removeOriginalMessage)
            .map(async (guild) => {
                const channel = guild.channels.cache.find((c) => c.name === this.options.contestChannelName);
                if (!channel?.isSendable()) {
                    return;
                }
                try {
                    await channel.send({embeds: [embed], components});
                } catch (error) {
                    logger.error(`Unable to sync message to ${guild.name}`, error);
                }
            });

        await Promise.all(sends);
    }
}
