import type {DiscordMessage} from '../dto/discord-message';
import {invalid, valid, type ValidatorResult} from '../dto/validator-result';

export interface AddParticipantFields {
    characterName: string;
    characterRealm: string;
    embedImageUrl: string;
    authorDiscordId: string;
}

const BYTES_IN_MB = 1024 * 1024;
const MAX_NAME_LENGTH = 30;
const FORBIDDEN_IN_NAME = /[|/\\?&_*!@ ]/;
const FORBIDDEN_IN_REALM = /[|/\\?&_*!@]/;

/** Expected message: "Name - Realm" on the first line (anything below is a free-form description) plus one image. */
export function validateAddParticipantMessage(
    msg: DiscordMessage,
    maxImageSizeMb: number,
): ValidatorResult<AddParticipantFields> {
    const firstLine = msg.message.split('\n')[0] ?? '';
    const characterFields = firstLine.split('-');
    if (characterFields.length !== 2) {
        return invalid('Пожалуйста, укажите имя и сервер персонажа первой строкой, через дефис');
    }

    const characterName = (characterFields[0] ?? '').trim();
    const characterRealm = (characterFields[1] ?? '').trim();

    if (characterName.length < 3) {
        return invalid('Пожалуйста, введите имя вашего персонажа');
    }

    if (characterRealm.length < 4) {
        return invalid('Пожалуйста, введите ваш рилм');
    }

    if (characterName.length > MAX_NAME_LENGTH || FORBIDDEN_IN_NAME.test(characterName)) {
        return invalid('Пожалуйста, введите корректное имя персонажа');
    }

    if (characterRealm.length > MAX_NAME_LENGTH || FORBIDDEN_IN_REALM.test(characterRealm)) {
        return invalid('Пожалуйста, введите корректное название рилма');
    }

    const [imageToShow, ...otherImages] = msg.attachedImages;
    if (!imageToShow) {
        return invalid('Вы должны добавить одно изображение к сообщению');
    }

    if (otherImages.length > 0) {
        return invalid('Вы можете добавить не более одного изображения к сообщению');
    }

    if (imageToShow.filesizeBytes > maxImageSizeMb * BYTES_IN_MB) {
        return invalid(`Размер изображения должен быть не более ${String(maxImageSizeMb)} мегабайт`);
    }

    return valid({
        characterName,
        characterRealm,
        embedImageUrl: imageToShow.imageUrl,
        authorDiscordId: msg.authorId,
    });
}
