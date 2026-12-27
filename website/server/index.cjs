// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { MongoClient, ObjectId, GridFSBucket } = require('mongodb');
const { Readable } = require('stream');
const { pipeline } = require('node:stream/promises');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const passport = require('passport');

// Import utilities
const { ImageUploadError, MAX_IMAGE_BYTES, normalizeImageUpload } = require('./utilities/imageUpload.cjs');
const { sendErrorResponse } = require('./utilities/errorHelpers.cjs');
const {
	encryptOptionalApiKeys,
	prepareOptionalApiKeyUpdate,
	decryptOptionalApiKey
} = require('./utilities/apiEncryption.cjs');
const { deleteBot } = require('./utilities/botUtilities.cjs');
const {
	hasGuildAdminPermission,
	isDiscordAuthorizationValid
} = require('./utilities/discordGuildAuthorization.cjs');

// Import middleware
const { validateUser } = require('./middleware/validateUser.cjs');
const { validateBotInput } = require('./middleware/validateBot.cjs');
const { validateUserInput } = require('./middleware/validateUserInput.cjs');

// Import authentication
const { hashPassword, authenticateToken } = require('./authentication/authentication.cjs');
const { createGoogleStrategy, createDiscordStrategy } = require('./authentication/strategies.cjs');

const app = express();

app.set('trust proxy', 1);

app.use(cors({
	origin: process.env.CLIENT_URL,
	credentials: true,
	methods: ['GET', 'POST', 'PUT', 'DELETE']
}));
app.use(cookieParser());
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        httpOnly: true,
        maxAge: 15 * 60 * 1000
    }
}));
app.use(passport.initialize());

// MongoDB setup
const mongodbUri = process.env.MONGODB_CONNECTION_STRING;
const mongodbDatabaseName = process.env.MONGODB_DATABASE_NAME || 'bubloo';
const mongoClientOptions = {
    serverSelectionTimeoutMS: 60000, // Timeout after 60s of trying to find a server
    socketTimeoutMS: 60000,          // Timeout after 60s of inactivity on a socket
};

// JWT setup
const jwtSecretKey = process.env.JWT_SECRET_KEY;

// Port setup
const port = process.env.PORT;
console.log('Port to listen:', port);

// Multer setup - stores the file temporarily in memory
const storage = multer.memoryStorage();
const upload = multer({
	storage: storage,
	limits: {
		fileSize: MAX_IMAGE_BYTES,
		files: 1,
		fields: 0,
		parts: 1
	}
});

function handleImageUpload(req, res, next) {
	upload.single('bot-profile-picture')(req, res, (error) => {
		if (!error) {
			return next();
		}

		if (error instanceof multer.MulterError) {
			const isFileTooLarge = error.code === 'LIMIT_FILE_SIZE';
			return sendErrorResponse(
				res,
				isFileTooLarge ? 413 : 400,
				isFileTooLarge ? 'The image must be 5 MB or smaller.' : 'Invalid image upload.'
			);
		}

		return next(error);
	});
}

let database;

// The DB collections
let usersCollection;
let botsCollection;
let credsCollection;

// The buckets
let botImagesBucket;

async function pingMongodb() {
	const client = new MongoClient(mongodbUri);

	try {
		await client.connect();
		await client.db("admin").command({ ping: 1 });
        console.log("Connected successfully to server and ping successful.");
	} catch (error) {
		console.error('Error pinging MongoDB:', error);
	} finally {
		client.close();
	}
}

async function connectToMongodb() {
	console.log('Attempting to connect to MongoDB...');
	const client = new MongoClient(mongodbUri, mongoClientOptions);

	try {
		await client.connect();
		console.log('Successfully connected to MongoDB!');

		database = client.db(mongodbDatabaseName);

		// Initialize all the collections
		usersCollection = database.collection('users');
		botsCollection = database.collection('bots');
		credsCollection = database.collection('creds');

		// Initialize all the buckets
		botImagesBucket = new GridFSBucket(database, {
			bucketName: 'bot_images'
		});
	} catch (error) {
		console.error('MongoDB connection failed:', error);
		process.exit(1);
	}
}

function setupPassport() {
	// Passport setup
	passport.use(createGoogleStrategy(usersCollection, credsCollection));
	passport.use(createDiscordStrategy(usersCollection, credsCollection));
}

connectToMongodb().then(() => {
	app.listen(port, () => { console.log(`Bubloo API is listening on port ${port}.`) });

	setupPassport();

	app.get('/api/verify-auth/', authenticateToken(usersCollection), (req, res) => {
		console.log('User authenticated with valid JWT token, responding.');
		res.status(204).end();
	});

	app.post('/api/login/', async (req, res) => {
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const userData = req.body;

		if (!userData.email || !userData.password) {
			return sendErrorResponse(res, 400, 'Please provide an email or a password.');
		}

		const userEmail = userData.email;
		const userPassword = userData.password;
		
		console.log('User to fetch:', userEmail);

		try {
			console.log(`Attempting to fetch ${userEmail}...`)
			const documentToFetch = await usersCollection.findOne({ email: userEmail });
			console.log('Fetch complete.');

			if (!documentToFetch) {
				return sendErrorResponse(res, 404, `Your email ${userEmail} cannot be found in our database.`);
			}

			if (!documentToFetch.email || !documentToFetch.password) {
				console.log('User cannot be found in the database.');
				return sendErrorResponse(res, 401, 'Your email or password could not be found in our database.');
			}

			// Check and insert token version
			if (!documentToFetch.tokenVersion) {
				const updateResult = await usersCollection.updateOne(
					{ '_id': documentToFetch._id },
					{ $set: { 'tokenVersion': 0 } }
				);

				if (updateResult.matchedCount === 0) {
					console.error('Could not find user when updating token version.');
					return sendErrorResponse(res, 404, 'Could not find your account while updating token.');
				}
			}

			console.log('User found, authenticating...');
			const userValidation = await validateUser(userPassword, documentToFetch.password);
			if (userValidation === false) {
				console.log('Password is incorrect.');
				return sendErrorResponse(res, 401, 'The password you entered is incorrect.');
			}

			const payload = {
				id: documentToFetch._id,
				email: documentToFetch.email,
				tokenVersion: documentToFetch.tokenVersion
			};

			const DURATION_DAYS = 7;
			const cookieAgeMs = DURATION_DAYS * 24 * 60 * 60 * 1000; 
			const tokenExpiry = `${DURATION_DAYS}d`;

			const token = jwt.sign(payload, jwtSecretKey, { expiresIn: tokenExpiry });

			res.status(200).cookie('auth_token', token, {
				httpOnly: true,
				secure: process.env.NODE_ENV === 'production',
				sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
				maxAge: cookieAgeMs
			}).json({
				'message': 'You have successfully logged in, redirecting...'
			});
		} catch (error) {
			console.error('Error while fetching user:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.post('/api/signup/', async (req, res) => {
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const userData = req.body;
		if (!userData.email || !userData.password) {
			return sendErrorResponse(res, 400, 'Please provide an email or a password.');
		}

		const userEmail = userData.email;
		console.log('Creating user:', userEmail);

		if (await usersCollection.findOne({ email: userEmail })) {
			return sendErrorResponse(res, 409, 'User already exists.');
		}

		let userPassword;
		try {
			userPassword = await hashPassword(userData.password);
			console.log('Hashed user password created.');
		} catch (error) {
			console.error('Error while hashing password:', error);
			return sendErrorResponse(res, 500, 'An internal server error occurred while proccessing the passwrod.', error);
		}

		const userDataToStore = {
			'email': userEmail,
			'password': userPassword,
			'bots': [],
			'tokenVersion': 0
		};

		try {
			const result = await usersCollection.insertOne(userDataToStore);

			res.status(201).json({
				'message': 'You have successfully signed up!'
			});
		} catch (error) {
			console.error('Error while creating user:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.post('/api/logout/', async (req, res) => {
		const token = req.cookies.auth_token;
		if (req.session) {
			delete req.session.discordAuthorization;
		}
		
		if (token) {
			try {
				// Try to verify and invalidate
				const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
				
				await usersCollection.updateOne(
					{ '_id': new ObjectId(decoded.id) },
					{ $inc: { tokenVersion: 1 } }
				);
				
				console.log(`User ${decoded.id} logged out.`);
			} catch (error) {
				// Token invalid - clear cookie too
				console.log('Logout with invalid token:', error.message);
			}
		}
		
		// Always clear the cookie
		res.clearCookie('auth_token', {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
			path: '/'
		});
		
		res.status(200).json({ message: 'Logged out successfully' });
	});

	app.get('/api/user/get/', authenticateToken(usersCollection), async (req, res) => {
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		if (!ObjectId.isValid(req.user.id)) {
			console.log('Failed to fetch user data - invalid format:', req.user.id);
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		try {
			const userId = new ObjectId(req.user.id);

			const fetchedUser = await usersCollection.findOne({ '_id': userId });

			const payload = {
				id: fetchedUser._id,
				email: fetchedUser.email
			};

			res.status(200).json({
				'message': 'User fetch successful.',
				'user': payload
			});
		} catch (error) {
			console.error('An error occurred while fetching user data:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.put('/api/user/edit/', authenticateToken(usersCollection), validateUserInput, async (req, res) => {
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		if (!ObjectId.isValid(req.user.id)) {
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		try {
			const userId = new ObjectId(req.user.id);

			const userData = req.body;
			const originalUserData = await usersCollection.findOne({ '_id': userId });

			if (!originalUserData) {
				return sendErrorResponse(res, 404, 'User not found.');
			}

			// Check if the changed email is not the email from the database
			if (userData.email !== originalUserData.email) {
				// Validate if new email exists already
				const emailToFind = await usersCollection.findOne({ 'email': userData.email });

				if (emailToFind) {
					return sendErrorResponse(res, 409, 'User already exists.');
				}
			}

			// Password change logic
			if (userData.new_password) {
				// Validate password
				const passwordValidation = await validateUser(userData.old_password, originalUserData.password);

				if (passwordValidation === false) {
					return sendErrorResponse(res, 401, 'The password you entered is incorrect.');
				}

				// Only if new_password exists and validation passed
				if (userData.new_password) { 
					userData.password = await hashPassword(userData.new_password); 
					delete userData.new_password;
				}

				delete userData.old_password;
			}

			// Iterate over each value to update
			Object.keys(userData).forEach((userDataKey) => {
				originalUserData[userDataKey] = userData[userDataKey];
			});

			const result = await usersCollection.updateOne(
				{ '_id': userId },
				{ $set: userData }
			);

			if (result.matchedCount === 0) {
				return sendErrorResponse(res, 404, 'User not found.');
			}

			res.status(200).json({
				'message': 'User updated successfully.'
			});
		} catch (error) {
			console.error('An error occurred while updating user:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.delete('/api/user/delete/', authenticateToken(usersCollection), async (req, res) => {
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}

		if (!ObjectId.isValid(req.user.id)) {
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		try {
			const userId = new ObjectId(req.user.id);

			const userResult = await usersCollection.findOne({ '_id': userId });

			if (!userResult) {
				return sendErrorResponse(res, 404, `Could not find the user ${req.user.id}.`);
			}

			if (userResult.bots.length !== 0) {
				console.log(`Deleting ${userResult.bots.length} bots...`);
				
				for (let i = 0; i < userResult.bots.length; i++) {
					const bot = userResult.bots[i];
					console.log(`Attempting to delete bot ${i + 1} out of ${userResult.bots.length}...`);

					if (!ObjectId.isValid(bot)) {
						console.warn(`Bot ${i + 1} has an invalid object ID:`, bot);
						continue;
					}

					try {
						const botToDelete = await botsCollection.findOne({ '_id': new ObjectId(bot) });

						if (!botToDelete) {
							console.warn(`Failed to find bot ${i + 1}:`, bot);
							continue;
						}

						const botId = botToDelete._id;
						if (!botId) {
							console.warn('Bot ID not available for bot:', botToDelete);
							continue;
						}

						await deleteBot(botsCollection, usersCollection, botImagesBucket, botId, userId, false);
						console.log(`Successfully deleted bot ${i + 1}`);
					} catch (error) {
						console.error(`Error deleting bot ${i + 1}:`, error);
					}
				}
			}

			// Delete the user
			const deletedResult = await usersCollection.deleteOne({ '_id': userId });

			if (deletedResult.deletedCount === 0) {
				return sendErrorResponse(res, 404, `Could not find the user ${req.user.id} while deleting.`);
			}

			// Clear the auth token
			res.clearCookie('auth_token', {
				httpOnly: true,
				secure: process.env.NODE_ENV === 'production',
				sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
				path: '/'
			});

			res.status(200).json({
				'message': 'User deleted successfully.'
			});
		} catch (error) {
			console.error('Error deleting user:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.get('/api/oauth2/google/', passport.authenticate('google', { scope: ['profile', 'email'] }));

	app.get('/api/oauth2/callback/google/',
		passport.authenticate('google', {
			failureRedirect: `${process.env.CLIENT_URL}/login`,
			session: false
		}),
		(req, res) => {
			const token = req.user.token;

			const DURATION_DAYS = 7;
			const cookieAgeMs = DURATION_DAYS * 24 * 60 * 60 * 1000; 

			res.status(200).cookie('auth_token', token, {
				httpOnly: true,
				secure: process.env.NODE_ENV === 'production',
				sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
				maxAge: cookieAgeMs
			}).redirect(`${process.env.CLIENT_URL}/dashboard`);
		}
	);

	app.get('/api/oauth2/discord/', passport.authenticate('discord', { scope: ['identify', 'email', 'guilds'] }));

	app.get('/api/oauth2/callback/discord/',
		passport.authenticate('discord', {
			failureRedirect: `${process.env.CLIENT_URL}/login`,
			session: false
		}), (req, res) => {
			const token = req.user.token;
			req.session.discordAuthorization = {
				accountId: req.user.accountId,
				discordUserId: req.user.discordUserId,
				guilds: req.user.discordGuilds,
				expiresAt: Date.now() + 10 * 60 * 1000
			};
			const DURATION_DAYS = 7;
			const cookieAgeMs = DURATION_DAYS * 24 * 60 * 60 * 1000; 

			req.session.save((error) => {
				if (error) {
					console.error('Failed to save Discord authorization session.');
					return sendErrorResponse(res, 500, 'Could not complete Discord sign-in.');
				}

				res.status(200).cookie('auth_token', token, {
					httpOnly: true,
					secure: process.env.NODE_ENV === 'production',
					sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
					maxAge: cookieAgeMs
				}).redirect(`${process.env.CLIENT_URL}/dashboard`);
			});
		}
	);

	app.post('/api/bot/create/', authenticateToken(usersCollection), validateBotInput, async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}

		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const botData = req.body;
		if (!botData) {
			return sendErrorResponse(res, 400, 'No bot data provided.');
		}

		if (!ObjectId.isValid(req.user.id)) {
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		const discordAuthorization = req.session?.discordAuthorization;
		if (!isDiscordAuthorizationValid(discordAuthorization, req.user.id, botData.user_id)) {
			return sendErrorResponse(res, 403, 'Sign in with Discord again to verify your server permissions.');
		}

		if (!credsCollection) {
			return sendErrorResponse(res, 503, 'Discord account verification is unavailable.');
		}

		try {
			const linkedDiscordCredential = await credsCollection.findOne({
				userId: new ObjectId(req.user.id),
				provider: 'discord',
				subject: botData.user_id
			});
			if (!linkedDiscordCredential) {
				return sendErrorResponse(res, 403, 'The Discord account must be linked to your Bubloo account.');
			}
		} catch (error) {
			console.error('Failed to verify the linked Discord account.');
			return sendErrorResponse(res, 503, 'Discord account verification is unavailable.');
		}

		const hasPermission = hasGuildAdminPermission(discordAuthorization.guilds, botData.server_id);
		if (!hasPermission) {
			return sendErrorResponse(res, 403, 'You must have Administrator or Manage Server permission in this Discord server.');
		}

		if (await botsCollection.findOne({ 'server_id': botData.server_id })) {
			return sendErrorResponse(res, 409, 'Bot already exists in server.');
		}

		const botDataToStore = {
			'name': botData.name,
			'persona': botData.persona,
			'server_id': botData.server_id,
			'user_id': botData.user_id,
			...encryptOptionalApiKeys(botData),
			'image_id': botData.image_id,
			'image_filename': botData.image_filename
		};

		let insertedBotId;

		try {
			const result = await botsCollection.insertOne(botDataToStore);
			insertedBotId = result.insertedId;
			console.log('Bot created:', insertedBotId);
		} catch (error) {
			console.error('Error creating bot:', error);
			return sendErrorResponse(res, 500, 'An internal server error occurred, please try again.', error);
		}

		const userId = new ObjectId(req.user.id);
		console.log('User ID to add:', userId);

		try {
			const result = await usersCollection.updateOne(
				{ _id: userId },
				{ $addToSet: { 'bots': insertedBotId } }
			);

			console.log('Successfully appended bot to user bots');

			res.status(201).json({
				'message': 'Bot successfully created and added to your account.',
				'botId': insertedBotId
			});
		} catch (error) {
			console.error('An error occurred while adding bot to user:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred, please try again.', error);
		}
	});

	app.get('/api/bot/get/all/', authenticateToken(usersCollection), async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}

		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		let bots;
		try {
			const fetchedUser = await usersCollection.findOne({ '_id': new ObjectId(req.user.id) });

			if (!fetchedUser) {
				console.error(`User with ID ${req.user.id} not found.`);
				return sendErrorResponse(res, 404, 'User not found.');
			}

			bots = fetchedUser.bots;
			console.log('Bots from user fetch:', bots);
		} catch (error) {
			console.error('Error while fetching user:', error);
			return sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}

		try {
			// Use Promise.all to loop through each bot
			const fetchedBots = await Promise.all(
				bots.map(async (bot, index) => {
					// Convert the string to an ObjectId first
					bot = new ObjectId(bot);

					console.log(`Fetching bot ${index + 1} of ${bots.length}:`, bot);
					const fetchedBot = await botsCollection.findOne({ '_id': bot });
					
					if (!fetchedBot) {
						console.warn(`Bot with ID ${bot} not found.`);
						return null;
					}

					// Decrypt the API key
					fetchedBot.google_ai_api = decryptOptionalApiKey(fetchedBot.google_ai_api);

					// Decrypt the weather API key
					fetchedBot.openweathermap_api = decryptOptionalApiKey(fetchedBot.openweathermap_api);

					// Decrypt the Vyntr API key
					fetchedBot.vyntr_api = decryptOptionalApiKey(fetchedBot.vyntr_api);

					return fetchedBot;
				})
			);

			// Filter out null values (missing bots)
			const validBots = fetchedBots.filter(bot => bot !== null);

			if (validBots.length !== bots.length) {
				res.status(200).send({
					'message': 'Some bots were not fetched.',
					'bots': validBots
				});
			} else {
				res.status(200).send({
					'message': 'All bots were successfully fetched.',
					'bots': validBots
				});
			}
		} catch (error) {
			console.error('An error occurred while fetching all bots:', error);
			return sendErrorResponse(res, 500, 'Failed to fetch bots.');
		}
	});

	app.get('/api/bot/get/:id', authenticateToken(usersCollection), async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const botId = req.params.id;

		if (!ObjectId.isValid(botId)) {
			return sendErrorResponse(res, 400, 'Invalid bot ID format.');
		}

		try {
			const botObjectId = new ObjectId(botId);
			const owner = await usersCollection.findOne({
				_id: new ObjectId(req.user.id),
				bots: botObjectId
			});
			if (!owner) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}

			const fetchedBot = await botsCollection.findOne({ _id: botObjectId });
			if (!fetchedBot) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}

			// Decrypt the API key
			fetchedBot.google_ai_api = decryptOptionalApiKey(fetchedBot.google_ai_api);

			// Decrypt the weather API key
			fetchedBot.openweathermap_api = decryptOptionalApiKey(fetchedBot.openweathermap_api);

			// Decrypt the Vyntr API key
			fetchedBot.vyntr_api = decryptOptionalApiKey(fetchedBot.vyntr_api);

			res.status(200).json({
				'bot': fetchedBot
			});
		} catch (error) {
			console.error('An error occurred while fetching bot:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.put('/api/bot/edit/:id', authenticateToken(usersCollection), validateBotInput, async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const botData = req.body;
		if (!botData) {
			return sendErrorResponse(res, 400, 'No bot data provided.');
		}

		const { encryptedApiKeys, fieldsToUnset } = prepareOptionalApiKeyUpdate(botData);
		Object.assign(botData, encryptedApiKeys);
		for (const field of Object.keys(fieldsToUnset)) {
			delete botData[field];
		}

		// Validate the ID format
		if (!ObjectId.isValid(req.params.id)) {
			return sendErrorResponse(res, 400, 'Invalid bot ID format.');
		}

		// Validate the image and old image ID formats
		if (!ObjectId.isValid(req.body.image_id)) {
			return sendErrorResponse(res, 400, 'Invalid images ID format.');
		}

		if (!ObjectId.isValid(req.body.old_image_id)) {
			return sendErrorResponse(res, 400, 'Invalid old image ID format.');
		}

		if (botData._id && !ObjectId.isValid(botData._id)) {
			return sendErrorResponse(res, 400, 'Invalid bot ID format.');
		}

		if (!ObjectId.isValid(req.user.id)) {
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		const botId = new ObjectId(req.params.id);

		try {
			if (botData._id && !new ObjectId(botData._id).equals(botId)) {
				return sendErrorResponse(res, 400, 'Bot ID does not match the requested bot.');
			}

			const owner = await usersCollection.findOne({
				_id: new ObjectId(req.user.id),
				bots: botId
			});
			if (!owner) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}

			const existingBot = await botsCollection.findOne({ _id: botId });
			if (!existingBot) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}
			if (!ObjectId.isValid(existingBot.image_id) || !new ObjectId(existingBot.image_id).equals(new ObjectId(req.body.old_image_id))) {
				return sendErrorResponse(res, 400, 'Invalid old image ID for this bot.');
			}

			const guildAssociationChanged =
				botData.server_id !== existingBot.server_id ||
				botData.user_id !== existingBot.user_id;
			if (guildAssociationChanged) {
				const discordAuthorization = req.session?.discordAuthorization;
				if (!isDiscordAuthorizationValid(discordAuthorization, req.user.id, botData.user_id)) {
					return sendErrorResponse(res, 403, 'Sign in with Discord again to change this server association.');
				}
				if (!hasGuildAdminPermission(discordAuthorization.guilds, botData.server_id)) {
					return sendErrorResponse(res, 403, 'You must have Administrator or Manage Server permission in this Discord server.');
				}
			}

			const duplicateBot = await botsCollection.findOne({
				'server_id': botData.server_id,
				'_id': { $ne: botId }
			});
			if (duplicateBot) {
				return sendErrorResponse(res, 409, 'Bot already exists in server.');
			}

			// Delete the _id from being set
			delete botData._id;

			const update = { $set: botData };
			if (Object.keys(fieldsToUnset).length > 0) {
				update.$unset = fieldsToUnset;
			}

			const result = await botsCollection.updateOne(
				{ _id: botId },
				update
			);

			// Check that the bot was found
			if (result.matchedCount === 0) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}
			
			// Delete previous image from GridFS
			if (req.body.image_id !== req.body.old_image_id) {
				await botImagesBucket.delete(new ObjectId(req.body.old_image_id));
			}

			console.log(`Updated bot with ID ${req.params.id} successfully.`);
			res.status(200).json({
				message: 'Bot successfully updated.'
			});
		} catch (error) {
			console.error('Error while updating bot:', error);
			sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.delete('/api/bot/delete/', authenticateToken(usersCollection), async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}

		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const botData = req.body;
		if (!botData || !ObjectId.isValid(botData._id)) {
			return sendErrorResponse(res, 400, 'Invalid bot ID format.');
		}
		try {
			const result = await deleteBot(botsCollection, usersCollection, botImagesBucket, botData._id, req.user.id);
			res.status(200).json({
				'message': 'Bot deleted successfully.',
				'result': result
			});
		} catch (error) {
			console.log('An error occurred while deleting bot:', error);
			
			// Map error messages to appropriate status codes
			if (error.message.includes('Invalid') || error.message.includes('format')) {
				return sendErrorResponse(res, 400, error.message);
			}
			if (error.message.includes('not found')) {
				return sendErrorResponse(res, 404, error.message);
			}

			return sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.delete('/api/bot/delete-conv/', authenticateToken(usersCollection), async (req, res) => {
		if (!botsCollection) {
			return sendErrorResponse(res, 503, 'The bots collection is unavailable.');
		}
		if (!usersCollection) {
			return sendErrorResponse(res, 503, 'The users collection is unavailable.');
		}

		const botData = req.body;
		if (!botData || !ObjectId.isValid(botData._id)) {
			return sendErrorResponse(res, 400, 'Invalid bot ID format.');
		}
		if (!ObjectId.isValid(req.user.id)) {
			return sendErrorResponse(res, 400, 'Invalid user ID format.');
		}

		try {
			const botId = new ObjectId(botData._id);
			const owner = await usersCollection.findOne({
				_id: new ObjectId(req.user.id),
				bots: botId
			});
			if (!owner) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}

			const result = await botsCollection.updateOne(
				{ '_id': botId },
				{ $set: { 'conversations': [] } }
			);
			if (result.matchedCount === 0) {
				return sendErrorResponse(res, 404, 'Bot not found.');
			}

			res.status(200).json({
				'message': 'Bot conversations deleted successfully.',
				'result': result
			});
		} catch (error) {
			console.log('An error occurred while deleting bot:', error);
			
			if (error.message.includes('Invalid') || error.message.includes('format')) {
				return sendErrorResponse(res, 400, error.message);
			}
			if (error.message.includes('not found')) {
				return sendErrorResponse(res, 404, error.message);
			}

			return sendErrorResponse(res, 500, 'An internal server error occurred.', error);
		}
	});

	app.post('/api/bot/image-upload/', authenticateToken(usersCollection), handleImageUpload, async (req, res, next) => {
		if (!req.file) {
			return sendErrorResponse(res, 400, 'Please upload an image.');
		}

		let image;
		try {
			image = await normalizeImageUpload(req.file);
		} catch (error) {
			if (error instanceof ImageUploadError) {
				return sendErrorResponse(res, 400, error.message);
			}
			return next(error);
		}

		const uploadStream = botImagesBucket.openUploadStream(image.filename, {
			contentType: image.mimeType
		});

		try {
			await pipeline(Readable.from([image.buffer]), uploadStream);
		} catch (error) {
			console.error('GridFS image upload failed:', error);
			return sendErrorResponse(res, 500, 'Failed to upload image.');
		}

		return res.status(201).json({
			message: 'Image successfully uploaded and staged.',
			fileId: uploadStream.id,
			filename: uploadStream.filename
		});
	});

	app.get('/api/bot/image-download/:id', async (req, res) => {
		console.log('Image download requested for ID:', req.params.id);

		if (!ObjectId.isValid(req.params.id)) {
			return sendErrorResponse(res, 400, 'Invalid image ID format.');
		}
		
		try {
			const bucket = new GridFSBucket(database, { bucketName: 'bot_images' });
			
			// Verify the file exists first
			const files = await bucket.find({ _id: new ObjectId(req.params.id) }).toArray();
			console.log('Found files:', files);
			
			if (files.length === 0) {
				console.log('No file found with that ID');
				return sendErrorResponse(res, 404, 'Image not found.');
			}
			
			const downloadStream = bucket.openDownloadStream(new ObjectId(req.params.id));

			const contentTypes = new Map([
				['image/png', 'image/png'],
				['image/jpeg', 'image/jpeg'],
				['image/jpg', 'image/jpeg'],
				['image/webp', 'image/webp']
			]);
			res.set('Content-Type', contentTypes.get(files[0].contentType) || 'application/octet-stream');
			res.set('X-Content-Type-Options', 'nosniff');

			res.set('Cache-Control', 'public, max-age=86400');

			downloadStream.on('error', (error) => {
				console.error('Download stream error:', error);
				if (!res.headersSent) {
					return sendErrorResponse(res, 404, 'Image to download not found.');
				}
			});
			
			downloadStream.pipe(res);
		} catch (error) {
			console.error('Error in image download:', error);
			if (!res.headersSent) {
				sendErrorResponse(res, 500, 'An error occurred while downloading the image.');
			}
		}
	});

	let clients = [];
	let latestUptime = 0;

	app.post('/api/uptime/', (req, res) => {
		const body = req.body;

		const uptime = body.uptime;
		const pingSecret = body.secret;

		if (!pingSecret || pingSecret !== process.env.PING_SECRET) {
			console.error('Unauthorized ping.');
			return res.status(401).json({
				message: 'Unauthorized to access this route.',
			});
		}

		console.log('Current uptime:', uptime);

		latestUptime = uptime;

		for (const client of clients) {
			client.res.write(`data: ${JSON.stringify({ uptime: latestUptime })}\n\n`);
		}

		return res.status(200).json({
			message: 'Successfully pinged server.',
		});
	});

	app.get('/api/uptime-events/', (req, res)  => {
		res.set({
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			'Connection': 'keep-alive',
		});

		res.write(`data: ${JSON.stringify({ uptime: latestUptime })}\n\n`);

		const client = { id: Date.now(), res };
		clients.push(client);

		req.on('close', () => {
			clients = clients.filter(c => c.id !== client.id);
		});
	})
});