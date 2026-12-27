<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { computed, onUnmounted, ref, watch } from 'vue';
	import { vibrate } from '@/utilities/vibrate';

	const props = defineProps({
		showBotDialog: Boolean,
		isEditingBot: Boolean,
		botToDisplay: Object
	});

	const emit = defineEmits(['closeBotDialog', 'refreshBots']);
	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const discordClientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
	const steps = ['General', 'Discord', 'Integrations', 'Review'];
	const currentStep = ref(0);
	const botForm = ref({});
	const pendingImageFile = ref(null);
	const pendingImageUrl = ref('');
	const botProfilePicker = ref(null);
	const errorToDisplay = ref('');
	const isSubmitting = ref(false);
	const revealedKeys = ref({});
	let oldImageId = null;

	const currentImageUrl = computed(() => {
		if (!botForm.value.image_id) return '';
		return `${apiBaseUrl}/api/bot/image-download/${botForm.value.image_id}`;
	});

	watch(() => props.showBotDialog, (isOpen) => {
		if (!isOpen) return;
		clearPendingImage();
		botForm.value = { ...(props.botToDisplay || {}) };
		currentStep.value = 0;
		pendingImageFile.value = null;
		errorToDisplay.value = '';
		isSubmitting.value = false;
		revealedKeys.value = {};
		oldImageId = botForm.value.image_id || null;
	});

	function handleImageUpload(event) {
		clearPendingImage();
		pendingImageFile.value = event.target.files?.[0] || null;
		if (pendingImageFile.value) pendingImageUrl.value = URL.createObjectURL(pendingImageFile.value);
		event.target.value = '';
		errorToDisplay.value = '';
	}

	function clearPendingImage() {
		if (pendingImageUrl.value) URL.revokeObjectURL(pendingImageUrl.value);
		pendingImageUrl.value = '';
		pendingImageFile.value = null;
	}

	function goBack() {
		currentStep.value = Math.max(currentStep.value - 1, 0);
		errorToDisplay.value = '';
	}

	function validateCurrentStep() {
		errorToDisplay.value = '';

		if (currentStep.value === 0) {
			if (!botForm.value.name?.trim()) errorToDisplay.value = 'Add a name for your bot to continue.';
			else if (!botForm.value.persona?.trim()) errorToDisplay.value = 'Add a personality description to continue.';
			else if (!props.isEditingBot && !pendingImageFile.value) errorToDisplay.value = 'Choose a profile image for your new bot.';
		}

		if (currentStep.value === 1) {
			if (!botForm.value.server_id?.trim()) errorToDisplay.value = 'Enter the Discord server ID to continue.';
			else if (!botForm.value.user_id?.trim()) errorToDisplay.value = 'Enter the administrator user ID to continue.';
		}

		return !errorToDisplay.value;
	}

	function goNext() {
		if (!validateCurrentStep()) return;
		currentStep.value = Math.min(currentStep.value + 1, steps.length - 1);
	}

	function goToStep(index) {
		if (index < currentStep.value) {
			errorToDisplay.value = '';
			currentStep.value = index;
		}
	}

	async function uploadImage() {
		if (!pendingImageFile.value) return null;

		const formData = new FormData();
		formData.append('bot-profile-picture', pendingImageFile.value);

		try {
			const response = await fetch(`${apiBaseUrl}/api/bot/image-upload/`, {
				method: 'POST',
				body: formData,
				credentials: 'include'
			});
			const data = await response.json();

			if (!response.ok) {
				errorToDisplay.value = data.message || 'We could not upload that image. Please try another file.';
				return null;
			}

			return data;
		} catch (error) {
			console.error('Error uploading bot image:', error);
			errorToDisplay.value = 'We could not upload that image. Check your connection and try again.';
			return null;
		}
	}

	async function createBot() {
		if (!discordClientId) {
			errorToDisplay.value = 'Set VITE_DISCORD_CLIENT_ID in website/.env before creating a bot.';
			return;
		}

		const imageData = await uploadImage();
		if (!imageData) {
			if (!errorToDisplay.value) errorToDisplay.value = 'Choose a profile image before creating your bot.';
			return;
		}

		botForm.value.image_id = imageData.fileId;
		botForm.value.image_filename = imageData.filename;

		try {
			const response = await fetch(`${apiBaseUrl}/api/bot/create/`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(botForm.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				errorToDisplay.value = responseJson.message || 'We could not create your bot. Check the details and try again.';
				return;
			}

			const inviteUrl = new URL('https://discord.com/oauth2/authorize');
			inviteUrl.searchParams.set('client_id', discordClientId);
			inviteUrl.searchParams.set('permissions', '201575424');
			inviteUrl.searchParams.set('integration_type', '0');
			inviteUrl.searchParams.set('scope', 'bot');
			window.open(inviteUrl.toString(), '_blank', 'noopener,noreferrer');

			closeBotDialog();
			emit('refreshBots');
		} catch (error) {
			console.error('Error creating bot:', error);
			errorToDisplay.value = 'We could not create your bot. Check your connection and try again.';
		}
	}

	async function saveBot() {
		if (pendingImageFile.value) {
			const imageData = await uploadImage();
			if (!imageData) return;
			botForm.value.image_id = imageData.fileId;
			botForm.value.image_filename = imageData.filename;
		}

		if (oldImageId) botForm.value.old_image_id = oldImageId;

		try {
			const response = await fetch(`${apiBaseUrl}/api/bot/edit/${botForm.value._id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(botForm.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				errorToDisplay.value = responseJson.message || 'We could not save your changes. Please try again.';
				return;
			}

			closeBotDialog();
			emit('refreshBots');
		} catch (error) {
			console.error('Error saving bot:', error);
			errorToDisplay.value = 'We could not save your changes. Check your connection and try again.';
		}
	}

	async function deleteBot() {
		if (!window.confirm(`Do you wish to delete the bot ${botForm.value.name}? This action cannot be undone.`)) return;

		try {
			const response = await fetch(`${apiBaseUrl}/api/bot/delete/`, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(botForm.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				errorToDisplay.value = responseJson.message || 'We could not delete this bot.';
				return;
			}

			closeBotDialog();
			emit('refreshBots');
		} catch (error) {
			console.error('Error deleting bot:', error);
			errorToDisplay.value = 'We could not delete this bot. Check your connection and try again.';
		}
	}

	async function deleteConversations() {
		if (!window.confirm(`Do you wish to delete all conversations from ${botForm.value.name}? This action cannot be undone.`)) return;

		try {
			const response = await fetch(`${apiBaseUrl}/api/bot/delete-conv/`, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(botForm.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				errorToDisplay.value = responseJson.message || 'We could not clear conversation history.';
				return;
			}

			closeBotDialog();
			emit('refreshBots');
		} catch (error) {
			console.error('Error clearing bot conversations:', error);
			errorToDisplay.value = 'We could not clear conversation history. Check your connection and try again.';
		}
	}

	async function handleSubmit() {
		vibrate([10]);
		if (isSubmitting.value || !validateCurrentStep()) return;
		if (!botForm.value.name?.trim() || !botForm.value.persona?.trim()) {
			errorToDisplay.value = 'Add a bot name and personality before continuing.';
			currentStep.value = 0;
			return;
		}
		if (!botForm.value.server_id?.trim() || !botForm.value.user_id?.trim()) {
			errorToDisplay.value = 'Add the Discord server and administrator IDs before continuing.';
			currentStep.value = 1;
			return;
		}
		if (!props.isEditingBot && !pendingImageFile.value) {
			errorToDisplay.value = 'Choose a profile image before creating your bot.';
			currentStep.value = 0;
			return;
		}
		isSubmitting.value = true;
		try {
			if (props.isEditingBot) await saveBot();
			else await createBot();
		} finally {
			isSubmitting.value = false;
		}
	}

	function closeBotDialog() {
		errorToDisplay.value = '';
		clearPendingImage();
		emit('closeBotDialog');
	}

	function toggleKeyVisibility(key) {
		revealedKeys.value[key] = !revealedKeys.value[key];
	}

	function keyIsConfigured(key) {
		return Boolean(botForm.value[key]?.trim());
	}

	onUnmounted(clearPendingImage);
</script>

<template>
	<div v-if="showBotDialog" class="dialog-backdrop" @click.self="closeBotDialog">
		<section class="bot-wizard" role="dialog" aria-modal="true" :aria-labelledby="'bot-wizard-title'">
			<header class="wizard-header">
				<div class="wizard-title-block">
					<div class="wizard-brand-mark"><img src="/branding/favicon.svg" alt="" /></div>
					<div>
						<p class="ui-eyebrow">{{ isEditingBot ? 'COMPANION SETTINGS' : 'NEW COMPANION' }}</p>
						<h1 id="bot-wizard-title">{{ isEditingBot ? 'Make it yours.' : 'Let’s make it yours.' }}</h1>
					</div>
				</div>
				<button class="icon-close" type="button" aria-label="Close dialog" @click="closeBotDialog"><md-icon>close</md-icon></button>
			</header>

			<div class="wizard-progress" aria-label="Bot setup steps">
				<button
					v-for="(step, index) in steps"
					:key="step"
					type="button"
					class="progress-step"
					:class="{ current: currentStep === index, complete: currentStep > index }"
					:aria-current="currentStep === index ? 'step' : undefined"
					:disabled="index >= currentStep"
					@click="goToStep(index)">
					<span class="progress-number"><md-icon v-if="currentStep > index">check</md-icon><template v-else>0{{ index + 1 }}</template></span>
					<span class="progress-name">{{ step }}</span>
				</button>
			</div>

			<form class="wizard-form" @submit.prevent="handleSubmit">
				<div class="wizard-body">
					<section v-if="currentStep === 0" class="wizard-step">
						<div class="step-intro">
							<p class="ui-eyebrow">01 / GENERAL INFORMATION</p>
							<h2>Start with a personality.</h2>
							<p>Choose how your companion appears and the kind of voice it brings to your community.</p>
						</div>

						<div class="identity-fields">
							<div class="ui-field">
								<label for="bot-name">Bot name <span class="required-mark">Required</span></label>
								<input id="bot-name" v-model="botForm.name" maxlength="60" placeholder="e.g. Moss, Nova, or Bubloo" required />
								<p class="ui-field-hint">This is the name your community will see.</p>
							</div>
							<div class="ui-field">
								<label for="bot-persona">Personality <span class="required-mark">Required</span></label>
								<textarea id="bot-persona" v-model="botForm.persona" rows="5" placeholder="Describe the tone, character, and helpful boundaries for your companion…" required></textarea>
								<p class="ui-field-hint">Be specific about how it should speak and what it should prioritize.</p>
							</div>
						</div>

						<div class="avatar-field">
							<div class="avatar-preview">
								<img v-if="pendingImageUrl" :src="pendingImageUrl" alt="Selected bot avatar preview" />
								<img v-else-if="currentImageUrl" :src="currentImageUrl" alt="Current bot avatar" />
								<md-icon v-else>add_a_photo</md-icon>
							</div>
							<div class="avatar-copy">
								<label>Profile image <span class="required-mark">{{ isEditingBot ? 'Optional' : 'Required' }}</span></label>
								<p>{{ pendingImageFile?.name || botForm.image_filename || 'A square image works best.' }}</p>
								<button class="ui-button ui-button-secondary upload-button" type="button" @click="botProfilePicker?.click()">
									<md-icon>upload</md-icon>{{ pendingImageFile || botForm.image_filename ? 'Change image' : 'Choose image' }}
								</button>
								<input ref="botProfilePicker" class="visually-hidden-file" type="file" name="bot-profile-picture" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" @change="handleImageUpload" />
							</div>
						</div>

						<div v-if="isEditingBot" class="bot-id-note">
							<span>BOT RECORD ID</span><code>{{ botForm._id }}</code>
							<p>Generated by Bubloo. This is not a Discord application ID.</p>
						</div>
					</section>

					<section v-else-if="currentStep === 1" class="wizard-step">
						<div class="step-intro">
							<p class="ui-eyebrow">02 / DISCORD CONFIGURATION</p>
							<h2>Point it to your server.</h2>
							<p>These IDs tell Bubloo which Discord community and administrator this companion belongs to.</p>
						</div>

						<div class="field-stack">
							<div class="ui-field">
								<label for="server-id">Discord server ID <span class="required-mark">Required</span></label>
								<input id="server-id" v-model.trim="botForm.server_id" inputmode="numeric" autocomplete="off" placeholder="Your Discord server ID" required />
								<p class="ui-field-hint">Enable Developer Mode in Discord, then copy the server ID.</p>
							</div>
							<div class="ui-field">
								<label for="administrator-id">Administrator user ID <span class="required-mark">Required</span></label>
								<input id="administrator-id" v-model.trim="botForm.user_id" inputmode="numeric" autocomplete="off" placeholder="Your Discord user ID" required />
								<p class="ui-field-hint">Use the Discord user ID of the server administrator.</p>
							</div>
						</div>

						<div class="discord-tip"><span><md-icon>info</md-icon></span><p>These are Discord IDs, not usernames or invite links. They associate this configuration with your server.<span v-if="!isEditingBot"> Before creating, sign in with Discord and grant guild access so Bubloo can verify that you have Administrator or Manage Server permission.</span></p></div>
					</section>

					<section v-else-if="currentStep === 2" class="wizard-step">
						<div class="step-intro">
							<p class="ui-eyebrow">03 / INTEGRATIONS</p>
							<h2>Add helpful extras.</h2>
							<p>Every integration is optional. Leave a key blank to keep that tool disabled.</p>
						</div>

						<div class="integration-list">
							<div class="integration-card">
								<div class="integration-heading"><span class="integration-icon legacy"><md-icon>auto_awesome</md-icon></span><div><h3>Google AI <span>Legacy</span></h3><p>Compatibility field only; the Go bot currently uses Ollama or Groq for inference.</p></div></div>
								<div class="ui-field key-field">
									<label for="google-key">Google AI API key <span class="optional-mark">Optional</span></label>
									<div class="secret-input">
										<input id="google-key" v-model="botForm.google_ai_api" :type="revealedKeys.google_ai_api ? 'text' : 'password'" autocomplete="off" placeholder="Leave empty to skip" />
										<button type="button" :aria-label="revealedKeys.google_ai_api ? 'Hide Google AI key' : 'Show Google AI key'" @click="toggleKeyVisibility('google_ai_api')"><md-icon>{{ revealedKeys.google_ai_api ? 'visibility_off' : 'visibility' }}</md-icon></button>
									</div>
								</div>
							</div>

							<div class="integration-card">
								<div class="integration-heading"><span class="integration-icon weather"><md-icon>partly_cloudy_day</md-icon></span><div><h3>Weather lookups</h3><p>Lets your bot answer weather questions for a location.</p></div></div>
								<div class="ui-field key-field">
									<label for="weather-key">OpenWeatherMap API key <span class="optional-mark">Optional</span></label>
									<div class="secret-input">
										<input id="weather-key" v-model="botForm.openweathermap_api" :type="revealedKeys.openweathermap_api ? 'text' : 'password'" autocomplete="off" placeholder="Leave empty to skip" />
										<button type="button" :aria-label="revealedKeys.openweathermap_api ? 'Hide weather key' : 'Show weather key'" @click="toggleKeyVisibility('openweathermap_api')"><md-icon>{{ revealedKeys.openweathermap_api ? 'visibility_off' : 'visibility' }}</md-icon></button>
									</div>
								</div>
							</div>

							<div class="integration-card">
								<div class="integration-heading"><span class="integration-icon search"><md-icon>travel_explore</md-icon></span><div><h3>Web search</h3><p>Lets your bot use Vyntr Search when looking for current information.</p></div></div>
								<div class="ui-field key-field">
									<label for="vyntr-key">Vyntr Search API key <span class="optional-mark">Optional</span></label>
									<div class="secret-input">
										<input id="vyntr-key" v-model="botForm.vyntr_api" :type="revealedKeys.vyntr_api ? 'text' : 'password'" autocomplete="off" placeholder="Leave empty to skip" />
										<button type="button" :aria-label="revealedKeys.vyntr_api ? 'Hide search key' : 'Show search key'" @click="toggleKeyVisibility('vyntr_api')"><md-icon>{{ revealedKeys.vyntr_api ? 'visibility_off' : 'visibility' }}</md-icon></button>
									</div>
								</div>
							</div>
						</div>
					</section>

					<section v-else class="wizard-step review-step">
						<div class="step-intro">
							<p class="ui-eyebrow">04 / REVIEW &amp; {{ isEditingBot ? 'SAVE' : 'CREATE' }}</p>
							<h2>{{ isEditingBot ? 'Your companion, refined.' : 'Ready to meet your companion?' }}</h2>
							<p>Take a final look. You can always update these settings later.</p>
						</div>

						<div class="review-card">
							<div class="review-identity">
								<div class="review-avatar">
									<img v-if="pendingImageUrl" :src="pendingImageUrl" :alt="`${botForm.name} avatar preview`" />
									<img v-else-if="currentImageUrl" :src="currentImageUrl" :alt="`${botForm.name} avatar`" />
									<md-icon v-else>forum</md-icon>
								</div>
								<div><span class="review-label">YOUR COMPANION</span><h3>{{ botForm.name || 'Unnamed companion' }}</h3><p>{{ botForm.image_filename || pendingImageFile?.name || 'Profile image selected' }}</p></div>
								<button class="review-edit" type="button" aria-label="Edit general information" @click="goToStep(0)"><md-icon>edit</md-icon></button>
							</div>
							<div class="review-persona"><span class="review-label">PERSONALITY</span><p>{{ botForm.persona }}</p></div>
							<div class="review-grid">
								<div class="review-detail"><span class="review-label">DISCORD SERVER ID</span><strong>{{ botForm.server_id }}</strong></div>
								<div class="review-detail"><span class="review-label">ADMINISTRATOR ID</span><strong>{{ botForm.user_id }}</strong></div>
							</div>
							<div class="review-integrations">
								<span class="review-label">INTEGRATIONS</span>
								<div class="integration-statuses">
									<span :class="{ configured: keyIsConfigured('google_ai_api') }"><i></i>Google AI legacy</span>
									<span :class="{ configured: keyIsConfigured('openweathermap_api') }"><i></i>Weather</span>
									<span :class="{ configured: keyIsConfigured('vyntr_api') }"><i></i>Web search</span>
								</div>
							</div>
						</div>

						<div v-if="isEditingBot" class="history-panel">
							<div class="history-heading"><div><span class="review-label">CONVERSATION HISTORY</span><p>{{ botForm.conversations?.length || 0 }} recent conversation groups</p></div><md-icon>forum</md-icon></div>
							<div v-if="botForm.conversations?.length" class="history-messages">
								<div v-for="(conversation, index) in botForm.conversations.slice(0, 3)" :key="index" class="history-message">
									<strong>{{ conversation.user?.name || 'Community member' }}</strong><p>{{ conversation.user?.message }}</p>
									<div v-if="conversation.bot"><span>{{ botForm.name }}</span><p>{{ conversation.bot }}</p></div>
								</div>
							</div>
							<p v-else class="history-empty">No conversation history yet. It will appear here after your bot is used.</p>
							<div class="danger-zone">
								<div><strong>Clear conversation history</strong><span>Remove saved messages for this server.</span></div>
								<button class="ui-button ui-button-danger" type="button" @click="deleteConversations"><md-icon>delete_sweep</md-icon> Clear history</button>
							</div>
							<div class="delete-bot-row">
								<div><strong>Delete this bot</strong><span>This permanently removes its settings and history.</span></div>
								<button class="ui-button ui-button-quiet" type="button" @click="deleteBot">Delete bot</button>
							</div>
						</div>
					</section>

					<div v-if="errorToDisplay" class="ui-alert wizard-alert" role="alert">{{ errorToDisplay }}</div>
				</div>

				<footer class="wizard-footer">
					<button class="ui-button ui-button-quiet" type="button" @click="currentStep === 0 ? closeBotDialog() : goBack()">
						<md-icon>{{ currentStep === 0 ? 'close' : 'arrow_back' }}</md-icon>{{ currentStep === 0 ? 'Cancel' : 'Back' }}
					</button>
					<div class="wizard-footer-right">
						<span class="step-counter">STEP {{ currentStep + 1 }} OF {{ steps.length }}</span>
						<button v-if="currentStep < steps.length - 1" class="ui-button" type="button" @click="goNext">
							Continue <md-icon>arrow_forward</md-icon>
						</button>
						<button v-else class="ui-button" type="submit" :disabled="isSubmitting">
							<md-icon>{{ isSubmitting ? 'progress_activity' : isEditingBot ? 'check' : 'auto_awesome' }}</md-icon>
							{{ isSubmitting ? 'Working…' : isEditingBot ? 'Save changes' : 'Create companion' }}
						</button>
					</div>
				</footer>
			</form>
		</section>
	</div>
</template>

<style scoped>
.dialog-backdrop {
	position: fixed;
	inset: 0;
	z-index: 1000;
	display: grid;
	place-items: center;
	padding: 24px;
	background: rgb(2 8 15 / 78%);
	backdrop-filter: blur(9px);
}

.bot-wizard {
	display: flex;
	flex-direction: column;
	width: min(820px, 100%);
	max-height: min(900px, calc(100vh - 48px));
	overflow: hidden;
	border: 1px solid var(--brand-line-strong);
	border-radius: 22px;
	background: #0c1929;
	box-shadow: 0 34px 100px rgb(0 0 0 / 55%);
}

.wizard-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 18px;
	padding: 23px 28px;
	border-bottom: 1px solid var(--brand-line);
	background: linear-gradient(110deg, rgb(119 231 207 / 5%), transparent 57%);
}

.wizard-title-block {
	display: flex;
	align-items: center;
	gap: 14px;
}

.wizard-brand-mark {
	display: grid;
	width: 48px;
	height: 48px;
	flex: 0 0 48px;
	place-items: center;
	border: 1px solid rgb(119 231 207 / 20%);
	border-radius: 15px;
	background: rgb(119 231 207 / 7%);
}

.wizard-brand-mark img {
	width: 35px;
}

.wizard-header .ui-eyebrow {
	font-size: 0.63rem;
}

.wizard-header h1 {
	margin: 4px 0 0;
	font-size: 1.55rem;
	letter-spacing: -0.05em;
}

.icon-close {
	display: grid;
	width: 40px;
	height: 40px;
	flex: 0 0 40px;
	place-items: center;
	border: 1px solid var(--brand-line);
	border-radius: 12px;
	background: var(--brand-surface);
	color: var(--brand-muted);
	cursor: pointer;
	transition: color 150ms ease, border-color 150ms ease;
}

.icon-close:hover {
	border-color: var(--brand-line-strong);
	color: var(--brand-text);
}

.wizard-progress {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	padding: 18px 28px 17px;
	border-bottom: 1px solid var(--brand-line);
}

.progress-step {
	position: relative;
	display: flex;
	align-items: center;
	gap: 9px;
	min-width: 0;
	padding: 0;
	border: 0;
	background: transparent;
	color: var(--brand-faint);
	text-align: left;
}

.progress-step:not(:last-child)::after {
	position: absolute;
	top: 50%;
	right: 8px;
	left: 39px;
	height: 1px;
	background: var(--brand-line);
	content: "";
	transform: translateY(-50%);
}

.progress-step.current,
.progress-step.complete {
	color: var(--brand-accent);
}

.progress-step.complete::after {
	background: rgb(119 231 207 / 55%);
}

.progress-step:disabled {
	opacity: 1;
}

.progress-number {
	position: relative;
	z-index: 1;
	display: grid;
	width: 30px;
	height: 30px;
	flex: 0 0 30px;
	place-items: center;
	border: 1px solid var(--brand-line-strong);
	border-radius: 50%;
	background: #0c1929;
	font-size: 0.67rem;
	font-weight: 750;
}

.progress-step.current .progress-number {
	border-color: var(--brand-accent);
	background: rgb(119 231 207 / 10%);
	box-shadow: 0 0 0 4px rgb(119 231 207 / 6%);
}

.progress-step.complete .progress-number {
	border-color: var(--brand-accent);
	background: var(--brand-accent);
	color: #08251e;
}

.progress-number md-icon {
	font-size: 16px;
}

.progress-name {
	position: relative;
	z-index: 1;
	padding-right: 20px;
	background: #0c1929;
	font-size: 0.78rem;
	font-weight: 650;
}

.wizard-form {
	display: flex;
	flex: 1;
	min-height: 0;
	flex-direction: column;
}

.wizard-body {
	overflow-y: auto;
	padding: 27px 32px 32px;
}

.wizard-step {
	display: grid;
	gap: 23px;
}

.step-intro h2 {
	margin: 7px 0 5px;
	font-size: clamp(1.55rem, 3vw, 2rem);
	letter-spacing: -0.055em;
}

.step-intro > p:last-child {
	max-width: 600px;
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.89rem;
	line-height: 1.65;
}

.step-intro .ui-eyebrow {
	font-size: 0.65rem;
}

.identity-fields {
	display: grid;
	grid-template-columns: 0.78fr 1.22fr;
	gap: 18px;
	align-items: start;
}

.identity-fields textarea {
	min-height: 146px;
}

.required-mark,
.optional-mark {
	margin-left: 5px;
	color: var(--brand-accent);
	font-size: 0.68rem;
	font-weight: 600;
}

.optional-mark {
	color: var(--brand-faint);
}

.avatar-field {
	display: flex;
	align-items: center;
	gap: 15px;
	padding: 15px;
	border: 1px solid var(--brand-line);
	border-radius: 14px;
	background: rgb(17 34 56 / 52%);
}

.avatar-preview,
.review-avatar {
	display: grid;
	overflow: hidden;
	flex: 0 0 auto;
	place-items: center;
	border: 1px solid var(--brand-line-strong);
	background: #0a1726;
	color: var(--brand-accent);
}

.avatar-preview {
	width: 68px;
	height: 68px;
	border-radius: 20px;
}

.avatar-preview img,
.review-avatar img {
	width: 100%;
	height: 100%;
	object-fit: cover;
}

.avatar-preview md-icon {
	font-size: 25px;
}

.avatar-copy {
	display: grid;
	gap: 4px;
	min-width: 0;
}

.avatar-copy label {
	font-size: 0.84rem;
	font-weight: 700;
}

.avatar-copy p {
	overflow: hidden;
	margin: 0 0 5px;
	color: var(--brand-muted);
	font-size: 0.75rem;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.upload-button {
	width: fit-content;
	min-height: 36px;
	padding: 0 11px;
	font-size: 0.77rem;
}

.upload-button md-icon {
	font-size: 17px;
}

.visually-hidden-file {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip: rect(0, 0, 0, 0);
	white-space: nowrap;
	clip-path: inset(50%);
}

.bot-id-note {
	display: grid;
	gap: 4px;
	padding: 12px 14px;
	border: 1px solid var(--brand-line);
	border-radius: 12px;
	background: #0a1726;
}

.bot-id-note span,
.review-label {
	color: var(--brand-faint);
	font-size: 0.61rem;
	font-weight: 750;
	letter-spacing: 0.1em;
}

.bot-id-note code {
	color: #cdd9e5;
	font-size: 0.78rem;
}

.bot-id-note p {
	margin: 0;
	color: var(--brand-faint);
	font-size: 0.72rem;
}

.field-stack {
	display: grid;
	gap: 18px;
	max-width: 600px;
}

.discord-tip {
	display: flex;
	align-items: flex-start;
	gap: 11px;
	max-width: 600px;
	padding: 14px;
	border: 1px solid rgb(145 170 255 / 16%);
	border-radius: 13px;
	background: rgb(145 170 255 / 5%);
}

.discord-tip > span {
	display: grid;
	width: 28px;
	height: 28px;
	flex: 0 0 28px;
	place-items: center;
	border-radius: 9px;
	background: rgb(145 170 255 / 10%);
	color: var(--brand-highlight);
}

.discord-tip md-icon {
	font-size: 17px;
}

.discord-tip p {
	margin: 2px 0 0;
	color: var(--brand-muted);
	font-size: 0.79rem;
	line-height: 1.6;
}

.integration-list {
	display: grid;
	gap: 12px;
}

.integration-card {
	display: grid;
	grid-template-columns: minmax(0, 0.92fr) minmax(240px, 1.08fr);
	align-items: center;
	gap: 22px;
	padding: 15px;
	border: 1px solid var(--brand-line);
	border-radius: 14px;
	background: #0a1726;
}

.integration-heading {
	display: flex;
	align-items: flex-start;
	gap: 11px;
}

.integration-heading > div {
	min-width: 0;
}

.integration-icon {
	display: grid;
	width: 36px;
	height: 36px;
	flex: 0 0 36px;
	place-items: center;
	border-radius: 11px;
}

.integration-icon md-icon {
	font-size: 19px;
}

.integration-icon.legacy {
	background: rgb(145 170 255 / 9%);
	color: var(--brand-highlight);
}

.integration-icon.weather {
	background: rgb(255 210 122 / 9%);
	color: #ffd27a;
}

.integration-icon.search {
	background: rgb(119 231 207 / 9%);
	color: var(--brand-accent);
}

.integration-heading h3 {
	margin: 0 0 4px;
	font-size: 0.87rem;
}

.integration-heading h3 span {
	margin-left: 5px;
	color: var(--brand-faint);
	font-size: 0.61rem;
	font-weight: 650;
	text-transform: uppercase;
}

.integration-heading p {
	margin: 0;
	color: var(--brand-faint);
	font-size: 0.73rem;
	line-height: 1.5;
}

.key-field {
	gap: 5px;
}

.key-field label {
	font-size: 0.74rem;
}

.key-field input {
	min-height: 40px;
	padding: 9px 43px 9px 11px;
	font-size: 0.81rem;
}

.secret-input {
	position: relative;
}

.secret-input button {
	position: absolute;
	top: 50%;
	right: 5px;
	display: grid;
	width: 32px;
	height: 32px;
	place-items: center;
	border: 0;
	border-radius: 8px;
	background: transparent;
	color: var(--brand-muted);
	transform: translateY(-50%);
	cursor: pointer;
}

.secret-input button:hover {
	background: var(--brand-panel);
	color: var(--brand-text);
}

.secret-input button md-icon {
	font-size: 18px;
}

.review-card,
.history-panel {
	border: 1px solid var(--brand-line);
	border-radius: 15px;
	background: #0a1726;
}

.review-card {
	padding: 18px;
}

.review-identity {
	display: flex;
	align-items: center;
	gap: 13px;
}

.review-avatar {
	width: 58px;
	height: 58px;
	border-radius: 17px;
}

.review-avatar md-icon {
	font-size: 22px;
}

.review-identity h3 {
	margin: 3px 0;
	font-size: 1.08rem;
}

.review-identity p {
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.75rem;
}

.review-edit {
	display: grid;
	width: 34px;
	height: 34px;
	margin-left: auto;
	place-items: center;
	border: 1px solid var(--brand-line);
	border-radius: 10px;
	background: var(--brand-surface);
	color: var(--brand-muted);
	cursor: pointer;
}

.review-edit:hover {
	color: var(--brand-accent);
}

.review-edit md-icon {
	font-size: 17px;
}

.review-persona {
	margin-top: 17px;
	padding-top: 14px;
	border-top: 1px solid var(--brand-line);
}

.review-persona p {
	display: -webkit-box;
	overflow: hidden;
	margin: 6px 0 0;
	color: #c4d1de;
	font-size: 0.82rem;
	line-height: 1.65;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 3;
}

.review-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
	margin-top: 15px;
	padding: 14px 0;
	border-top: 1px solid var(--brand-line);
	border-bottom: 1px solid var(--brand-line);
}

.review-detail {
	display: grid;
	gap: 5px;
	min-width: 0;
}

.review-detail strong {
	overflow: hidden;
	color: #dce5ef;
	font-size: 0.78rem;
	font-weight: 600;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.review-integrations {
	display: grid;
	gap: 8px;
	margin-top: 14px;
}

.integration-statuses {
	display: flex;
	flex-wrap: wrap;
	gap: 7px;
}

.integration-statuses span {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 6px 9px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-pill);
	color: var(--brand-faint);
	font-size: 0.69rem;
}

.integration-statuses i {
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: var(--brand-faint);
}

.integration-statuses .configured {
	border-color: rgb(119 231 207 / 20%);
	background: rgb(119 231 207 / 5%);
	color: var(--brand-accent);
}

.integration-statuses .configured i {
	background: var(--brand-accent);
}

.history-panel {
	overflow: hidden;
}

.history-heading {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 15px 16px;
	border-bottom: 1px solid var(--brand-line);
}

.history-heading p {
	margin: 4px 0 0;
	color: var(--brand-muted);
	font-size: 0.75rem;
}

.history-heading > md-icon {
	color: var(--brand-accent);
}

.history-messages {
	display: grid;
	gap: 11px;
	max-height: 210px;
	overflow: auto;
	padding: 13px 16px;
}

.history-message {
	padding: 10px 12px;
	border: 1px solid var(--brand-line);
	border-radius: 11px;
	background: var(--brand-surface);
}

.history-message strong,
.history-message span {
	color: var(--brand-accent);
	font-size: 0.7rem;
}

.history-message p {
	overflow-wrap: anywhere;
	margin: 4px 0 0;
	color: #c6d2df;
	font-size: 0.75rem;
	line-height: 1.55;
}

.history-message div {
	margin-top: 9px;
	padding-top: 8px;
	border-top: 1px solid var(--brand-line);
}

.history-empty {
	margin: 0;
	padding: 15px;
	color: var(--brand-faint);
	font-size: 0.78rem;
}

.danger-zone,
.delete-bot-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 15px;
	padding: 14px 16px;
	border-top: 1px solid var(--brand-line);
}

.danger-zone > div,
.delete-bot-row > div {
	display: grid;
	gap: 3px;
}

.danger-zone strong,
.delete-bot-row strong {
	color: #dce5ef;
	font-size: 0.77rem;
}

.danger-zone span,
.delete-bot-row span {
	color: var(--brand-faint);
	font-size: 0.69rem;
}

.danger-zone .ui-button,
.delete-bot-row .ui-button {
	min-height: 36px;
	flex: 0 0 auto;
	padding: 0 11px;
	font-size: 0.72rem;
}

.danger-zone .ui-button md-icon {
	font-size: 17px;
}

.wizard-alert {
	margin-top: 17px;
}

.wizard-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 15px 28px;
	border-top: 1px solid var(--brand-line);
	background: #0b1725;
}

.wizard-footer .ui-button {
	min-height: 42px;
}

.wizard-footer md-icon {
	font-size: 18px;
}

.wizard-footer-right {
	display: flex;
	align-items: center;
	gap: 16px;
}

.step-counter {
	color: var(--brand-faint);
	font-size: 0.64rem;
	font-weight: 700;
	letter-spacing: 0.1em;
}

@media (max-width: 680px) {
	.dialog-backdrop {
		align-items: end;
		padding: 0;
	}

	.bot-wizard {
		width: 100%;
		max-height: 94dvh;
		border-right: 0;
		border-bottom: 0;
		border-left: 0;
		border-radius: 20px 20px 0 0;
	}

	.wizard-header {
		padding: 16px 18px;
	}

	.wizard-brand-mark {
		width: 40px;
		height: 40px;
		flex-basis: 40px;
		border-radius: 13px;
	}

	.wizard-brand-mark img {
		width: 30px;
	}

	.wizard-header h1 {
		font-size: 1.23rem;
	}

	.wizard-progress {
		padding: 13px 17px;
	}

	.progress-step {
		justify-content: center;
	}

	.progress-step:not(:last-child)::after {
		right: -2px;
		left: 30px;
	}

	.progress-number {
		width: 28px;
		height: 28px;
		flex-basis: 28px;
	}

	.progress-name {
		display: none;
	}

	.wizard-body {
		padding: 23px 19px 24px;
	}

	.identity-fields {
		grid-template-columns: 1fr;
	}

	.identity-fields textarea {
		min-height: 120px;
	}

	.integration-card {
		grid-template-columns: 1fr;
		gap: 13px;
		padding: 13px;
	}

	.avatar-field {
		padding: 12px;
	}

	.wizard-footer {
		padding: 12px 16px max(12px, env(safe-area-inset-bottom));
	}

	.wizard-footer .ui-button {
		min-height: 40px;
		padding: 0 12px;
		font-size: 0.78rem;
	}

	.wizard-footer-right {
		gap: 9px;
	}

	.step-counter {
		font-size: 0.56rem;
	}
}

@media (max-width: 410px) {
	.step-intro h2 {
		font-size: 1.45rem;
	}

	.review-grid {
		grid-template-columns: 1fr;
	}

	.danger-zone,
	.delete-bot-row {
		align-items: flex-start;
		flex-direction: column;
	}
}
</style>
