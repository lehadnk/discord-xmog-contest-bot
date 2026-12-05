import {GenericContainer, type StartedTestContainer, Wait} from 'testcontainers';

export const IMGUR_TEST_CLIENT_ID = 'test-client-id';
export const IMGUR_FAKE_LINK = 'https://i.imgur.com/fake123.png';

/**
 * Imgur stand-in: a WireMock container speaking the one endpoint the bot uses (POST /3/image).
 * - correct `Authorization: Client-ID test-client-id` -> 200 with a fake link
 * - image url containing "rate-limited" -> 429 like the real API
 * - anything else (wrong client id) -> WireMock's default 404, which is not valid JSON
 */
export class ImgurMock {
    private constructor(private readonly container: StartedTestContainer) {}

    static async start(): Promise<ImgurMock> {
        const container = await new GenericContainer('wiremock/wiremock:3.9.1')
            .withExposedPorts(8080)
            .withWaitStrategy(Wait.forHttp('/__admin/mappings', 8080))
            .start();
        const mock = new ImgurMock(container);

        await mock.addStub({
            priority: 10,
            request: {
                method: 'POST',
                url: '/3/image',
                headers: {Authorization: {equalTo: `Client-ID ${IMGUR_TEST_CLIENT_ID}`}},
            },
            response: {
                status: 200,
                headers: {'Content-Type': 'application/json'},
                jsonBody: {data: {link: IMGUR_FAKE_LINK}, success: true, status: 200},
            },
        });
        await mock.addStub({
            priority: 1,
            request: {
                method: 'POST',
                url: '/3/image',
                bodyPatterns: [{contains: 'rate-limited'}],
            },
            response: {
                status: 429,
                headers: {'Content-Type': 'application/json'},
                jsonBody: {data: {error: 'Imgur is over capacity'}, success: false, status: 429},
            },
        });
        return mock;
    }

    get url(): string {
        return `http://${this.container.getHost()}:${this.container.getMappedPort(8080).toString()}`;
    }

    private async addStub(mapping: object) {
        const res = await fetch(`${this.url}/__admin/mappings`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(mapping),
        });
        if (!res.ok) throw new Error('WireMock stub failed: ' + (await res.text()));
    }

    /** Bodies of the upload requests the bot actually sent. */
    async receivedUploads(): Promise<any[]> {
        const res = await fetch(`${this.url}/__admin/requests`);
        const json: any = await res.json();
        return json.requests
            .filter((r: any) => r.request.url === '/3/image')
            .map((r: any) => ({headers: r.request.headers, body: JSON.parse(r.request.body)}));
    }

    async reset() {
        await fetch(`${this.url}/__admin/requests`, {method: 'DELETE'});
    }

    async stop() {
        await this.container.stop();
    }
}
