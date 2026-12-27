<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { ref, watch, onMounted, onUnmounted } from 'vue';
	import { RouterLink } from 'vue-router';
	import '@material/web/icon/icon.js';

	import fetchAllBots from '@/utilities/fetchAllBots';
	import fetchUserData from '@/utilities/fetchUserData';
	import { vibrate } from '@/utilities/vibrate';
	import { useUiStore } from '../stores/ui';
	import BotDialog from '@/components/BotDialog.vue';
	import AccountDialog from '@/components/AccountDialog.vue';
	import LoaderContainer from '@/components/LoaderContainer.vue';

	const uiStore = useUiStore();
	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const showBotDialog = ref(false);
	const serverBots = ref(null);
	const botToDisplay = ref({});
	const isEditingBot = ref(false);
	const showAccountDialog = ref(false);
	const userAccount = ref(null);
	const loaded = ref(false);
	const failure = ref(false);
	let fetchedUserAccount;

	function showCreateBotDialog() {
		vibrate([10]);
		showAccountDialog.value = false;
		isEditingBot.value = false;
		botToDisplay.value = {
			name: 'Bubloo',
			persona: "You are a helpful, warm, and concise AI companion for a Discord community. Follow the server owner's instructions, keep a respectful tone, and be clear when you are uncertain."
		};
		showBotDialog.value = true;
	}

	function showEditBotDialog(bot) {
		vibrate([10]);
		showAccountDialog.value = false;
		isEditingBot.value = true;
		botToDisplay.value = bot;
		showBotDialog.value = true;
	}

	function closeBotDialog() {
		botToDisplay.value = {};
		showBotDialog.value = false;
	}

	async function refreshBots() {
		serverBots.value = await fetchAllBots(apiBaseUrl);
	}

	async function loadWorkspace() {
		loaded.value = false;
		failure.value = false;
		const [bots, account] = await Promise.all([
			fetchAllBots(apiBaseUrl),
			fetchUserData(apiBaseUrl)
		]);

		if (bots === null || account === null) {
			serverBots.value = null;
			fetchedUserAccount = null;
			failure.value = true;
			loaded.value = true;
			return;
		}

		serverBots.value = bots;
		fetchedUserAccount = account;
		loaded.value = true;
	}

	function openAccountDialog() {
		vibrate([10]);
		showBotDialog.value = false;
		showAccountDialog.value = true;
		userAccount.value = fetchedUserAccount;
	}

	function closeAccountDialog() {
		uiStore.resetAccountPanel();
		showAccountDialog.value = false;
		userAccount.value = null;
	}

	watch(showBotDialog, (isOpen, _previous, onCleanup) => {
		if (!isOpen) return;
		const handleEscape = (event) => {
			if (event.key === 'Escape') closeBotDialog();
		};
		document.addEventListener('keydown', handleEscape);
		onCleanup(() => document.removeEventListener('keydown', handleEscape));
	});

	watch(showAccountDialog, (isOpen, _previous, onCleanup) => {
		if (!isOpen) return;
		const handleEscape = (event) => {
			if (event.key === 'Escape') closeAccountDialog();
		};
		document.addEventListener('keydown', handleEscape);
		onCleanup(() => document.removeEventListener('keydown', handleEscape));
	});

	watch(() => uiStore.openAccountPanel, (isTriggered) => {
		if (isTriggered) openAccountDialog();
	});

	onMounted(loadWorkspace);

	onUnmounted(() => {
		if (uiStore.openAccountPanel) uiStore.resetAccountPanel();
	});
</script>

<template>
	<div v-if="serverBots" class="dashboard-layout">
		<aside class="dashboard-sidebar" aria-label="Workspace navigation">
			<RouterLink to="/dashboard" class="sidebar-brand">
				<img src="/branding/favicon.svg" alt="" />
				<span>Bubloo <small>WORKSPACE</small></span>
			</RouterLink>
			<div class="sidebar-section-label">MENU</div>
			<RouterLink to="/dashboard" class="sidebar-link active" aria-label="Your companions" title="Your companions">
				<md-icon>space_dashboard</md-icon><span>Your companions</span>
			</RouterLink>
			<button type="button" class="sidebar-link" aria-label="Account settings" title="Account settings" @click="openAccountDialog">
				<md-icon>manage_accounts</md-icon><span>Account settings</span>
			</button>
			<RouterLink to="/" class="sidebar-link" aria-label="About Bubloo" title="About Bubloo">
				<md-icon>auto_awesome</md-icon><span>About Bubloo</span>
			</RouterLink>
			<div class="sidebar-footer">
				<div class="sidebar-status"><md-icon>forum</md-icon></div>
				<div><strong>Your space, your voice.</strong><span>Made for your community</span></div>
			</div>
		</aside>

		<section class="dashboard-content">
			<div class="dashboard-topline">
				<p><span class="breadcrumb-muted">Workspace</span><md-icon>chevron_right</md-icon> Your companions</p>
				<div class="workspace-indicator"><span></span> Connected</div>
			</div>

			<div class="dashboard-heading">
				<div>
					<p class="ui-eyebrow">YOUR DISCORD COMPANIONS</p>
					<h1>A little more <span>you.</span></h1>
					<p class="dashboard-description">Shape the personality and settings behind your community’s Bubloo.</p>
				</div>
				<button class="ui-button create-button" type="button" @click="showCreateBotDialog">
					<md-icon>add</md-icon> Create a bot
				</button>
			</div>

			<div class="workspace-summary">
				<div class="summary-label"><span class="summary-mark"><md-icon>forum</md-icon></span><span>YOUR WORKSPACE</span></div>
				<div class="summary-detail">
					<strong>{{ serverBots.length }}</strong>
					<span>{{ serverBots.length === 1 ? 'configured companion' : 'configured companions' }}</span>
				</div>
				<div class="summary-note">Your bot settings, all in one place.</div>
			</div>

			<div v-if="serverBots.length" class="bots-section">
				<div class="section-title-row">
					<div><h2>Your companions</h2><p>Choose one to update its settings or conversation history.</p></div>
					<span class="bot-count">{{ serverBots.length }} {{ serverBots.length === 1 ? 'BOT' : 'BOTS' }}</span>
				</div>

				<div class="bot-cards">
					<button
						v-for="serverBot in serverBots"
						:key="serverBot._id"
						class="bot-card"
						type="button"
						:aria-label="`Manage ${serverBot.name}`"
						@click="showEditBotDialog(serverBot)">
						<div class="bot-card-topline"><span class="bot-online-dot"></span><span>DISCORD COMPANION</span><md-icon>more_horiz</md-icon></div>
						<div class="bot-card-main">
							<div class="bot-image-wrapper">
								<img :src="`${apiBaseUrl}/api/bot/image-download/${serverBot.image_id}`" class="bot-image" :alt="`${serverBot.name} profile`" />
								<span class="avatar-online"></span>
							</div>
							<div class="bot-card-details">
								<h3>{{ serverBot.name }}</h3>
								<p>{{ serverBot.server_id ? `Server · ${serverBot.server_id}` : 'Your configured companion' }}</p>
							</div>
						</div>
						<div class="bot-card-footer"><span>Manage companion</span><md-icon>arrow_forward</md-icon></div>
					</button>
				</div>
			</div>

			<div v-else class="empty-state">
				<div class="empty-art">
					<div class="empty-art-ring"></div>
					<img src="/branding/favicon.svg" alt="" />
					<span>✦</span>
				</div>
				<p class="ui-eyebrow">A FRESH START</p>
				<h2>Your first companion<br />starts with a hello.</h2>
				<p>Give Bubloo a name and a personality, then connect it to your Discord server.</p>
				<button class="ui-button" type="button" @click="showCreateBotDialog"><md-icon>add</md-icon> Create your first bot</button>
			</div>

			<BotDialog
				:show-bot-dialog="showBotDialog"
				:is-editing-bot="isEditingBot"
				:bot-to-display="botToDisplay"
				@close-bot-dialog="closeBotDialog"
				@refresh-bots="refreshBots" />

			<AccountDialog
				:show-account-dialog="showAccountDialog"
				:user-account="userAccount"
				@close-account-dialog="closeAccountDialog" />
		</section>
	</div>

	<div v-else-if="!loaded && !failure" class="workspace-loading">
		<LoaderContainer loader-color="var(--brand-accent)" loading-text="Preparing your Bubloo workspace..." />
	</div>
	<div v-else class="workspace-error">
		<div class="error-mark"><md-icon>cloud_off</md-icon></div>
		<p class="ui-eyebrow">CONNECTION INTERRUPTED</p>
		<h1>Your workspace is taking a moment.</h1>
		<p>We couldn’t load your bots and account details. Check your connection, then try again.</p>
		<button class="ui-button ui-button-secondary" type="button" @click="loadWorkspace"><md-icon>refresh</md-icon> Try again</button>
	</div>
</template>

<style scoped>
.dashboard-layout {
	display: grid;
	grid-template-columns: 238px minmax(0, 1fr);
	align-items: start;
	gap: 34px;
	width: min(1320px, calc(100% - 64px));
	margin: 32px auto 70px;
}

.dashboard-sidebar {
	position: sticky;
	top: 24px;
	display: flex;
	flex-direction: column;
	min-height: 520px;
	padding: 18px 12px 14px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-lg);
	background:
		linear-gradient(180deg, rgb(119 231 207 / 3%), transparent 30%),
		var(--brand-surface);
}

.sidebar-brand {
	display: flex;
	align-items: center;
	gap: 11px;
	padding: 8px 10px 24px;
	color: var(--brand-text);
	font-size: 0.96rem;
	font-weight: 750;
	text-decoration: none;
}

.sidebar-brand img {
	width: 37px;
	height: 37px;
}

.sidebar-brand span {
	display: grid;
	gap: 2px;
}

.sidebar-brand small {
	color: var(--brand-faint);
	font-size: 0.57rem;
	font-weight: 700;
	letter-spacing: 0.14em;
}

.sidebar-section-label {
	padding: 10px 12px 8px;
	color: var(--brand-faint);
	font-size: 0.65rem;
	font-weight: 750;
	letter-spacing: 0.14em;
}

.sidebar-link {
	display: flex;
	align-items: center;
	gap: 11px;
	min-height: 45px;
	margin: 3px 0;
	padding: 0 12px;
	border: 1px solid transparent;
	border-radius: 11px;
	background: transparent;
	color: var(--brand-muted);
	font: inherit;
	font-size: 0.85rem;
	font-weight: 600;
	text-align: left;
	text-decoration: none;
	cursor: pointer;
	transition: color 150ms ease, background 150ms ease, border-color 150ms ease;
}

.sidebar-link md-icon {
	font-size: 19px;
}

.sidebar-link:hover {
	background: var(--brand-panel);
	color: var(--brand-text);
}

.sidebar-link.active {
	border-color: rgb(119 231 207 / 13%);
	background: rgb(119 231 207 / 9%);
	color: var(--brand-accent);
}

.sidebar-footer {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-top: auto;
	padding: 16px 8px 5px;
	border-top: 1px solid var(--brand-line);
}

.sidebar-status {
	display: grid;
	width: 34px;
	height: 34px;
	flex: 0 0 34px;
	place-items: center;
	border-radius: 11px;
	background: rgb(119 231 207 / 9%);
	color: var(--brand-accent);
}

.sidebar-status md-icon {
	font-size: 17px;
}

.sidebar-footer > div:last-child {
	display: grid;
	gap: 2px;
}

.sidebar-footer strong {
	color: #d7e2eb;
	font-size: 0.7rem;
}

.sidebar-footer span {
	color: var(--brand-faint);
	font-size: 0.66rem;
}

.dashboard-content {
	min-width: 0;
}

.dashboard-topline {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	min-height: 36px;
	margin: 0 0 27px;
	color: var(--brand-faint);
	font-size: 0.77rem;
}

.dashboard-topline p {
	display: flex;
	align-items: center;
	gap: 6px;
	margin: 0;
}

.dashboard-topline md-icon {
	font-size: 16px;
}

.breadcrumb-muted {
	color: var(--brand-muted);
}

.workspace-indicator {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	padding: 7px 10px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-pill);
	background: var(--brand-surface);
	color: var(--brand-muted);
	font-size: 0.7rem;
	font-weight: 600;
}

.workspace-indicator span {
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 10px rgb(119 231 207 / 60%);
}

.dashboard-heading {
	display: flex;
	align-items: flex-end;
	justify-content: space-between;
	gap: 20px;
	margin-bottom: 25px;
}

.dashboard-heading h1 {
	margin: 9px 0 8px;
	font-size: clamp(2.2rem, 4vw, 3.45rem);
	font-weight: 700;
	letter-spacing: -0.07em;
	line-height: 1.06;
}

.dashboard-heading h1 span {
	color: var(--brand-accent);
}

.dashboard-description {
	max-width: 550px;
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.94rem;
	line-height: 1.65;
}

.create-button {
	flex: 0 0 auto;
}

.create-button md-icon {
	font-size: 20px;
}

.workspace-summary {
	display: flex;
	align-items: center;
	gap: 20px;
	min-height: 86px;
	margin-bottom: 42px;
	padding: 17px 20px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-md);
	background:
		linear-gradient(100deg, rgb(119 231 207 / 6%), transparent 55%),
		var(--brand-surface);
}

.summary-label {
	display: flex;
	align-items: center;
	gap: 11px;
	padding-right: 20px;
	border-right: 1px solid var(--brand-line);
	color: var(--brand-muted);
	font-size: 0.65rem;
	font-weight: 700;
	letter-spacing: 0.1em;
}

.summary-mark {
	display: grid;
	width: 37px;
	height: 37px;
	place-items: center;
	border-radius: 12px;
	background: rgb(119 231 207 / 10%);
	color: var(--brand-accent);
}

.summary-mark md-icon {
	font-size: 19px;
}

.summary-detail {
	display: grid;
	gap: 1px;
}

.summary-detail strong {
	font-size: 1.2rem;
	letter-spacing: -0.03em;
}

.summary-detail span {
	color: var(--brand-muted);
	font-size: 0.76rem;
}

.summary-note {
	margin-left: auto;
	color: var(--brand-faint);
	font-size: 0.78rem;
}

.section-title-row {
	display: flex;
	align-items: flex-end;
	justify-content: space-between;
	gap: 16px;
	margin-bottom: 17px;
}

.section-title-row h2 {
	margin: 0;
	font-size: 1.16rem;
	letter-spacing: -0.035em;
}

.section-title-row p {
	margin: 5px 0 0;
	color: var(--brand-muted);
	font-size: 0.81rem;
}

.bot-count {
	padding: 6px 9px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-pill);
	color: var(--brand-faint);
	font-size: 0.63rem;
	font-weight: 750;
	letter-spacing: 0.1em;
}

.bot-cards {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
	gap: 14px;
}

.bot-card {
	position: relative;
	display: flex;
	flex-direction: column;
	min-width: 0;
	min-height: 200px;
	padding: 16px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-lg);
	background:
		radial-gradient(ellipse at 100% 0, rgb(119 231 207 / 6%), transparent 50%),
		var(--brand-surface);
	color: var(--brand-text);
	text-align: left;
	cursor: pointer;
	transition: transform 170ms var(--ease-standard), border-color 170ms var(--ease-standard), background 170ms var(--ease-standard);
}

.bot-card:hover {
	transform: translateY(-3px);
	border-color: rgb(119 231 207 / 42%);
	background-color: #102135;
}

.bot-card:focus-visible {
	outline-offset: 3px;
}

.bot-card-topline {
	display: flex;
	align-items: center;
	gap: 7px;
	color: var(--brand-faint);
	font-size: 0.61rem;
	font-weight: 750;
	letter-spacing: 0.1em;
}

.bot-card-topline md-icon {
	margin-left: auto;
	color: var(--brand-faint);
	font-size: 20px;
}

.bot-online-dot,
.avatar-online {
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 9px rgb(119 231 207 / 50%);
}

.bot-online-dot {
	width: 6px;
	height: 6px;
}

.bot-card-main {
	display: flex;
	align-items: center;
	gap: 14px;
	margin: 22px 0;
}

.bot-image-wrapper {
	position: relative;
	width: 60px;
	height: 60px;
	flex: 0 0 60px;
	overflow: hidden;
	border: 1px solid var(--brand-line-strong);
	border-radius: 18px;
	background: var(--brand-panel);
}

.bot-image {
	width: 100%;
	height: 100%;
	object-fit: cover;
}

.avatar-online {
	position: absolute;
	right: 2px;
	bottom: 2px;
	width: 10px;
	height: 10px;
	border: 2px solid var(--brand-surface);
}

.bot-card-details {
	min-width: 0;
}

.bot-card-details h3 {
	overflow: hidden;
	margin: 0 0 5px;
	font-size: 1.07rem;
	font-weight: 700;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.bot-card-details p {
	overflow: hidden;
	max-width: 100%;
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.75rem;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.bot-card-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-top: auto;
	padding-top: 12px;
	border-top: 1px solid var(--brand-line);
	color: var(--brand-muted);
	font-size: 0.76rem;
	font-weight: 600;
}

.bot-card-footer md-icon {
	color: var(--brand-accent);
	font-size: 18px;
	transition: transform 160ms ease;
}

.bot-card:hover .bot-card-footer md-icon {
	transform: translateX(3px);
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	max-width: 660px;
	margin: 44px auto 0;
	padding: 38px 28px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-xl);
	background:
		radial-gradient(ellipse at 50% 0, rgb(119 231 207 / 6%), transparent 55%),
		var(--brand-surface);
	text-align: center;
}

.empty-art {
	position: relative;
	display: grid;
	width: 122px;
	height: 122px;
	margin-bottom: 17px;
	place-items: center;
}

.empty-art-ring {
	position: absolute;
	inset: 6px;
	border: 1px solid rgb(119 231 207 / 24%);
	border-radius: 38% 62% 56% 44% / 47% 42% 58% 53%;
	background: rgb(119 231 207 / 4%);
	transform: rotate(-15deg);
}

.empty-art img {
	position: relative;
	width: 76px;
}

.empty-art > span {
	position: absolute;
	top: 0;
	right: 1px;
	color: var(--brand-accent);
	font-size: 18px;
}

.empty-state h2 {
	margin: 12px 0 9px;
	font-size: clamp(1.7rem, 4vw, 2.2rem);
	letter-spacing: -0.05em;
	line-height: 1.1;
}

.empty-state > p:not(.ui-eyebrow) {
	max-width: 430px;
	margin: 0 0 21px;
	color: var(--brand-muted);
	font-size: 0.9rem;
	line-height: 1.7;
}

.workspace-loading,
.workspace-error {
	display: grid;
	min-height: 62vh;
	place-content: center;
	padding: 30px 20px;
	text-align: center;
}

.workspace-loading :deep(.loader-wrapper) {
	gap: 13px;
}

.workspace-loading :deep(.loader-text) {
	color: var(--brand-muted) !important;
	font-size: 0.91rem;
}

.workspace-error {
	justify-items: center;
}

.error-mark {
	display: grid;
	width: 58px;
	height: 58px;
	margin-bottom: 21px;
	place-items: center;
	border: 1px solid rgb(255 154 154 / 19%);
	border-radius: 18px;
	background: rgb(255 154 154 / 8%);
	color: var(--brand-danger);
}

.error-mark md-icon {
	font-size: 26px;
}

.workspace-error h1 {
	max-width: 460px;
	margin: 12px 0;
	font-size: clamp(1.9rem, 5vw, 2.5rem);
	letter-spacing: -0.06em;
}

.workspace-error > p:not(.ui-eyebrow) {
	max-width: 440px;
	margin: 0 0 20px;
	color: var(--brand-muted);
	line-height: 1.7;
}

@media (max-width: 900px) {
	.dashboard-layout {
		grid-template-columns: 1fr;
		gap: 16px;
		width: calc(100% - 40px);
		margin-top: 20px;
	}

	.dashboard-sidebar {
		position: static;
		display: grid;
		grid-template-columns: auto repeat(3, max-content);
		align-items: center;
		min-height: 0;
		padding: 9px;
	}

	.sidebar-brand {
		padding: 5px 10px;
	}

	.sidebar-brand img {
		width: 31px;
		height: 31px;
	}

	.sidebar-brand small,
	.sidebar-section-label,
	.sidebar-footer {
		display: none;
	}

	.sidebar-link {
		min-height: 39px;
		margin: 0 2px;
		padding: 0 10px;
		font-size: 0.78rem;
	}
}

@media (max-width: 620px) {
	.dashboard-layout {
		width: calc(100% - 28px);
		margin: 13px auto 48px;
	}

	.dashboard-sidebar {
		grid-template-columns: 1fr repeat(3, 42px);
		padding: 7px;
	}

	.sidebar-brand {
		gap: 8px;
		padding: 3px 6px;
		font-size: 0.82rem;
	}

	.sidebar-brand img {
		width: 28px;
		height: 28px;
	}

	.sidebar-link {
		width: 40px;
		min-height: 38px;
		justify-content: center;
		padding: 0;
		font-size: 0;
	}

	.sidebar-link span {
		display: none;
	}

	.sidebar-link md-icon {
		font-size: 19px;
	}

	.dashboard-topline {
		margin-bottom: 20px;
	}

	.workspace-indicator {
		padding: 6px 8px;
		font-size: 0.64rem;
	}

	.dashboard-heading {
		align-items: stretch;
		flex-direction: column;
		gap: 18px;
		margin-bottom: 20px;
	}

	.dashboard-heading h1 {
		font-size: 2.4rem;
	}

	.create-button {
		width: 100%;
	}

	.workspace-summary {
		flex-wrap: wrap;
		gap: 12px;
		margin-bottom: 32px;
		padding: 14px;
	}

	.summary-label {
		padding-right: 12px;
		font-size: 0.58rem;
	}

	.summary-mark {
		width: 32px;
		height: 32px;
	}

	.summary-note {
		width: 100%;
		margin-left: 43px;
		font-size: 0.71rem;
	}

	.section-title-row {
		align-items: flex-start;
	}

	.section-title-row p {
		max-width: 245px;
		line-height: 1.5;
	}

	.bot-count {
		flex: 0 0 auto;
	}

	.bot-cards {
		grid-template-columns: 1fr;
	}

	.bot-card {
		min-height: 185px;
	}

	.empty-state {
		margin-top: 18px;
		padding: 28px 18px;
	}
}
</style>
