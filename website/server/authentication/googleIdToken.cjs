const { OAuth2Client } = require('google-auth-library');

const googleOAuthClient = new OAuth2Client();

async function verifyGoogleIdToken(idToken, audience, client = googleOAuthClient) {
    if (typeof audience !== 'string' || audience.length === 0) {
        throw new Error('Google OAuth client ID is not configured.');
    }

    const ticket = await client.verifyIdToken({ idToken, audience });
    return ticket.getPayload();
}

module.exports = { verifyGoogleIdToken };
