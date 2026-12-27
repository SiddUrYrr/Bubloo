// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
export default async function fetchUserData(apiBaseUrl) {
    try {
        const response = await fetch(`${apiBaseUrl}/api/user/get/`, {
            method: 'GET',
            credentials: 'include'
        });

        const responseJson = await response.json();
        
        if (response.ok) {
            return responseJson.user;
        } else {
            return null;
        }
    } catch (error) {
        console.error('An error occurred while fetching user:', error);
        return null;
    }
}