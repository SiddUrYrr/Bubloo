// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
export default async function fetchAllBots(baseUrl) {
    try {
        const response = await fetch(`${baseUrl}/api/bot/get/all`, {
            method: 'GET',
            credentials: 'include'
        });

        const responseJson = await response.json();
        if (!response.ok) {
            console.error('An error occurred while fetching all bots:', responseJson.message);
            return null;
        }

        return responseJson.bots;
    } catch (error) {
        console.error('An error occurred while fetching all bots:', error);
        return null;
    }
}