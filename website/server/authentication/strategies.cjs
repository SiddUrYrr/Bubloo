const GoogleStrategy = require('passport-google-oidc').Strategy;
const DiscordStrategy = require('passport-discord').Strategy;
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { getVerifiedDiscordEmail, getVerifiedGoogleEmail } = require('./verifiedOAuthEmail.cjs');
const { verifyGoogleIdToken } = require('./googleIdToken.cjs');

const googleCallbackURL = process.env.GOOGLE_CALLBACK_URL;

function createGoogleStrategy(usersCollection, credsCollection) {
    return new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: googleCallbackURL,
        scope: ['profile', 'email']
    }, async function verify(issuer, profile, context, idToken, cb) {
        try {
            const credential = await credsCollection.findOne({
                provider: issuer,
                subject: profile.id
            });

            if (!credential) {
                const verifiedClaims = await verifyGoogleIdToken(idToken, process.env.GOOGLE_CLIENT_ID);
                const userEmail = getVerifiedGoogleEmail(profile, verifiedClaims);
                if (!userEmail) {
                    return cb(new Error('Google account email must be verified.'));
                }

                const userExists = await usersCollection.findOne({ email: userEmail });

                let userId;

                if (!userExists) {
                    const userDataToStore = {
                        'email': userEmail,
                        'password': null,
                        'bots': [],
                        'tokenVersion': 0
                    };

                    const result = await usersCollection.insertOne(userDataToStore);

                    if (!result.insertedId) {
                        return cb(new Error('Error while inserting user.'));
                    }

                    userId = result.insertedId;
                } else {
                    userId = userExists._id;
                }

                const credsResult = await credsCollection.insertOne({
                    userId: userId,
                    provider: issuer,
                    subject: profile.id
                });

                if (!credsResult) {
                    return cb(new Error('Error while inserting credentials.'));
                }

                let payload;

                if (!userExists) {
                    payload = {
                        id: userId,
                        email: userDataToStore.email,
                        tokenVersion: userDataToStore.tokenVersion
                    };
                } else {
                    payload = {
                        id: userExists._id,
                        email: userExists.email,
                        tokenVersion: userExists.tokenVersion
                    };
                }

                const jwtSecretKey = process.env.JWT_SECRET_KEY;
                
                const DURATION_DAYS = 7;
                const cookieAgeMs = DURATION_DAYS * 24 * 60 * 60 * 1000; 
                const tokenExpiry = `${DURATION_DAYS}d`;

                const token = jwt.sign(payload, jwtSecretKey, { expiresIn: tokenExpiry });

                return cb(null, { token });
            }

            const fetchedUser = await usersCollection.findOne({ _id: credential.userId });

            if (!fetchedUser) {
                return cb(new Error('User does not exist.'));
            }

            const payload = {
                id: fetchedUser._id,
                email: fetchedUser.email,
                tokenVersion: fetchedUser.tokenVersion
            };

            const jwtSecretKey = process.env.JWT_SECRET_KEY;
            
            const DURATION_DAYS = 7;
			const tokenExpiry = `${DURATION_DAYS}d`;

            const token = jwt.sign(payload, jwtSecretKey, { expiresIn: tokenExpiry });

            return cb(null, { token });
        } catch (error) {
            console.error('Google OAuth processing failed (%s).', error?.name || 'UnknownError');
            return cb(error);
        }
    });
}

const discordCallbackURL = process.env.DISCORD_CALLBACK_URL;

function createDiscordStrategy(usersCollection, credsCollection) {
    return new DiscordStrategy({
        clientID: process.env.DISCORD_CLIENT_ID,
        clientSecret: process.env.DISCORD_CLIENT_SECRET,
        callbackURL: discordCallbackURL,
        scope: ['identify', 'email', 'guilds']
    }, async function(accessToken, refreshToken, profile, cb) {
        try {
            const credential = await credsCollection.findOne({
                provider: profile.provider,
                subject: profile.id
            });

            if (!credential) {
                const userEmail = getVerifiedDiscordEmail(profile);
                if (!userEmail) {
                    return cb(new Error('Discord account must have a verified email.'));
                }

                const userExists = await usersCollection.findOne({ email: userEmail });

                let userId;

                if (!userExists) {
                    const userDataToStore = {
                        'email': userEmail,
                        'password': null,
                        'bots': [],
                        'tokenVersion': 0
                    };

                    const result = await usersCollection.insertOne(userDataToStore);

                    if (!result.insertedId) {
                        return cb(new Error('Error while inserting user.'));
                    }

                    userId = result.insertedId;
                } else {
                    userId = userExists._id;
                }

                const credsResult = await credsCollection.insertOne({
                    userId: userId,
                    provider: profile.provider,
                    subject: profile.id
                });

                if (!credsResult) {
                    return cb(new Error('Error while inserting credentials.'));
                }

                let payload;

                if (!userExists) {
                    payload = {
                        id: userId,
                        email: userDataToStore.email,
                        tokenVersion: userDataToStore.tokenVersion
                    };
                } else {
                    payload = {
                        id: userExists._id,
                        email: userExists.email,
                        tokenVersion: userExists.tokenVersion
                    };
                }

                const jwtSecretKey = process.env.JWT_SECRET_KEY;
                
                const DURATION_DAYS = 7;
                const cookieAgeMs = DURATION_DAYS * 24 * 60 * 60 * 1000; 
                const tokenExpiry = `${DURATION_DAYS}d`;

                const token = jwt.sign(payload, jwtSecretKey, { expiresIn: tokenExpiry });

                return cb(null, {
                    token,
                    accountId: userId.toString(),
                    discordUserId: profile.id,
                    discordGuilds: Array.isArray(profile.guilds)
                        ? profile.guilds.map(({ id, permissions }) => ({ id, permissions }))
                        : null
                });
            }

            const fetchedUser = await usersCollection.findOne({ _id: credential.userId });

            if (!fetchedUser) {
                return cb(new Error('User does not exist.'));
            }

            const payload = {
                id: fetchedUser._id,
                email: fetchedUser.email,
                tokenVersion: fetchedUser.tokenVersion
            };

            const jwtSecretKey = process.env.JWT_SECRET_KEY;
            
            const DURATION_DAYS = 7;
			const tokenExpiry = `${DURATION_DAYS}d`;

            const token = jwt.sign(payload, jwtSecretKey, { expiresIn: tokenExpiry });

            return cb(null, {
                token,
                accountId: fetchedUser._id.toString(),
                discordUserId: profile.id,
                discordGuilds: Array.isArray(profile.guilds)
                    ? profile.guilds.map(({ id, permissions }) => ({ id, permissions }))
                    : null
            });
        } catch (error) {
            console.error('Discord OAuth processing failed (%s).', error?.name || 'UnknownError');
            return cb(error);
        }
    });
}

module.exports = { createGoogleStrategy, createDiscordStrategy };