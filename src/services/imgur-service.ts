import {logger} from '../logger';

const DEFAULT_API_URL = 'https://api.imgur.com';
const DEFAULT_TIMEOUT_MS = 10_000;

interface ImgurUploadResponse {
    data?: {link?: unknown; error?: unknown};
}

export class ImgurService {
    constructor(
        private readonly clientId: string,
        private readonly apiUrl: string = DEFAULT_API_URL,
        private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
    ) {}

    /** Re-hosts the image so it outlives the Discord CDN link. Returns null on any failure (callers fall back). */
    async uploadImageToImgur(temporaryImageUrl: string): Promise<string | null> {
        try {
            const response = await fetch(`${this.apiUrl}/3/image`, {
                method: 'POST',
                headers: {
                    Authorization: `Client-ID ${this.clientId}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({image: temporaryImageUrl}),
                signal: AbortSignal.timeout(this.timeoutMs),
            });

            const parsed = JSON.parse(await response.text()) as ImgurUploadResponse;
            const link = parsed.data?.link;
            if (typeof link === 'string') {
                return link;
            }

            logger.warn('Imgur did not return a link', parsed.data?.error);
            return null;
        } catch (error) {
            logger.error('Imgur upload error', error);
            return null;
        }
    }
}
