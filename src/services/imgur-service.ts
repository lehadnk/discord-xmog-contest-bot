export class ImgurService {
    private readonly imgurClientId;
    private readonly apiUrl: string;

    constructor(clientId?: string, apiUrl?: string) {
        this.imgurClientId = clientId || process.env.IMGUR_CLIENT_ID;
        this.apiUrl = apiUrl || process.env.IMGUR_API_URL || "https://api.imgur.com";
    }

    public async uploadImageToImgur(temporaryImageUrl: string): Promise<string> {
        let body = JSON.stringify({
            "image": temporaryImageUrl
        })

        let result = await fetch(`${this.apiUrl}/3/image`, {
            method: 'POST',
            headers: {
                "Authorization": `Client-ID ${this.imgurClientId}`,
                "Content-Type": "application/json",
            },
            body: body
        })
            .then(response => response.text())
            .then(result => {
                const parsedResponse = JSON.parse(result);
                return parsedResponse.data.link;
            })
            .catch(error => console.log('Imgur upload error', error));

        return result;
    };
}
