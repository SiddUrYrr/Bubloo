function getVerifiedDiscordEmail(profile) {
    if (profile?.verified !== true || typeof profile.email !== 'string') {
        return null;
    }

    return profile.email;
}

function getVerifiedGoogleEmail(profile, claims) {
    const email = profile?.emails?.[0]?.value;
    if (
        claims?.email_verified !== true ||
        typeof email !== 'string' ||
        claims.email !== email
    ) {
        return null;
    }

    return email;
}

module.exports = { getVerifiedDiscordEmail, getVerifiedGoogleEmail };
