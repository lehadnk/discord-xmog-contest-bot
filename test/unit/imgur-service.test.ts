import {ImgurService} from "../../src/services/imgur-service";

function fetchReturning(body: string) {
    return vi.fn(async (_url: string, _init: any) => ({text: async () => body}));
}

describe('ImgurService', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('posts the image url with the client id and returns the imgur link', async () => {
        const fetchMock = fetchReturning(JSON.stringify({data: {link: 'https://i.imgur.com/a.png'}}));
        vi.stubGlobal('fetch', fetchMock);

        const link = await new ImgurService('my-id', 'http://imgur.local').uploadImageToImgur('http://cdn/1.jpg');

        expect(link).toBe('https://i.imgur.com/a.png');
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('http://imgur.local/3/image');
        expect(init.method).toBe('POST');
        expect(init.headers.Authorization).toBe('Client-ID my-id');
        expect(JSON.parse(init.body)).toEqual({image: 'http://cdn/1.jpg'});
    });

    it('uses the real imgur api by default', async () => {
        const fetchMock = fetchReturning(JSON.stringify({data: {link: 'x'}}));
        vi.stubGlobal('fetch', fetchMock);
        delete process.env.IMGUR_API_URL;

        await new ImgurService('id').uploadImageToImgur('u');

        expect(fetchMock.mock.calls[0][0]).toBe('https://api.imgur.com/3/image');
    });

    it('reads client id and api url from the environment', async () => {
        const fetchMock = fetchReturning(JSON.stringify({data: {link: 'x'}}));
        vi.stubGlobal('fetch', fetchMock);
        vi.stubEnv('IMGUR_CLIENT_ID', 'env-id');
        vi.stubEnv('IMGUR_API_URL', 'http://env.local');

        await new ImgurService().uploadImageToImgur('u');
        vi.unstubAllEnvs();

        expect(fetchMock.mock.calls[0][0]).toBe('http://env.local/3/image');
        expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Client-ID env-id');
    });

    it('returns undefined (caller falls back to the discord url) on network errors', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));

        expect(await new ImgurService('id').uploadImageToImgur('u')).toBeUndefined();
    });

    it('returns undefined when imgur answers with garbage', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.stubGlobal('fetch', fetchReturning('<html>502 Bad Gateway</html>'));

        expect(await new ImgurService('id').uploadImageToImgur('u')).toBeUndefined();
    });

    it('returns undefined when imgur rejects the upload', async () => {
        vi.stubGlobal('fetch', fetchReturning(JSON.stringify({data: {error: 'rate limited'}, success: false, status: 429})));

        expect(await new ImgurService('id').uploadImageToImgur('u')).toBeUndefined();
    });
});
