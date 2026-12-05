import {ImgurMock, IMGUR_FAKE_LINK, IMGUR_TEST_CLIENT_ID} from '../helpers/imgurMock';
import {ImgurService} from '../../src/services/imgur-service';

let imgur: ImgurMock;

beforeAll(async () => {
    imgur = await ImgurMock.start();
});

afterAll(async () => {
    await imgur.stop();
});

beforeEach(async () => {
    await imgur.reset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('ImgurService against a real HTTP server (WireMock container)', () => {
    it('uploads an image url and returns the link', async () => {
        const service = new ImgurService(IMGUR_TEST_CLIENT_ID, imgur.url);

        expect(await service.uploadImageToImgur('http://cdn/pic.png')).toBe(IMGUR_FAKE_LINK);

        const [upload] = await imgur.receivedUploads();
        expect(upload.body).toEqual({image: 'http://cdn/pic.png'});
        expect(upload.headers['Content-Type']).toBe('application/json');
        expect(upload.headers.Authorization).toBe(`Client-ID ${IMGUR_TEST_CLIENT_ID}`);
    });

    it('returns null when imgur rejects the client id', async () => {
        const service = new ImgurService('wrong-id', imgur.url);

        expect(await service.uploadImageToImgur('http://cdn/pic.png')).toBeNull();
    });

    it('returns null when imgur answers 429', async () => {
        const service = new ImgurService(IMGUR_TEST_CLIENT_ID, imgur.url);

        expect(await service.uploadImageToImgur('http://cdn/rate-limited.png')).toBeNull();
    });

    it('returns null when imgur is unreachable', async () => {
        const service = new ImgurService(IMGUR_TEST_CLIENT_ID, 'http://127.0.0.1:1');

        expect(await service.uploadImageToImgur('http://cdn/pic.png')).toBeNull();
    });
});
