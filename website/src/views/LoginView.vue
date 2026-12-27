<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { ref } from 'vue';
	import { RouterLink } from 'vue-router';
	import { vibrate } from '@/utilities/vibrate';

	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const showPassword = ref(false);
	const isSubmitting = ref(false);
	const hasError = ref(false);
	const canSignUp = ref(false);
	const errorMessage = ref('');
	const loginDetails = ref({ email: '', password: '' });

	async function logUserIn() {
		vibrate([10]);
		hasError.value = false;
		errorMessage.value = '';
		canSignUp.value = false;
		if (!loginDetails.value.email || !loginDetails.value.password || isSubmitting.value) return;

		isSubmitting.value = true;
		try {
			const response = await fetch(`${apiBaseUrl}/api/login/`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(loginDetails.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				hasError.value = true;
				errorMessage.value = responseJson.message || 'We could not sign you in. Please try again.';
				canSignUp.value = response.status === 404;
				return;
			}

			document.location.href = '/dashboard';
		} catch (error) {
			console.error('Error sending user details:', error);
			hasError.value = true;
			errorMessage.value = 'We could not reach Bubloo. Check your connection and try again.';
		} finally {
			isSubmitting.value = false;
		}
	}

	async function signUserUp() {
		vibrate([10]);
		hasError.value = false;
		errorMessage.value = '';
		if (!loginDetails.value.email || !loginDetails.value.password || isSubmitting.value) return;

		isSubmitting.value = true;
		try {
			const response = await fetch(`${apiBaseUrl}/api/signup/`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(loginDetails.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (!response.ok) {
				hasError.value = true;
				errorMessage.value = responseJson.message || 'We could not create your account. Please try again.';
				return;
			}

			isSubmitting.value = false;
			await logUserIn();
		} catch (error) {
			console.error('Error sending user details:', error);
			hasError.value = true;
			errorMessage.value = 'We could not reach Bubloo. Check your connection and try again.';
		} finally {
			isSubmitting.value = false;
		}
	}

	function redirectToOAuthPage(provider) {
		vibrate([10]);
		window.location.href = `${apiBaseUrl}/api/oauth2/${provider}/`;
	}
</script>

<template>
	<div class="login-page">
		<div class="login-mobile-brand">
			<RouterLink to="/" aria-label="Bubloo home"><img src="/branding/logo.svg" alt="Bubloo" /></RouterLink>
		</div>

		<section class="login-panel">
			<RouterLink to="/" class="login-back"><md-icon>arrow_back</md-icon> Back to Bubloo</RouterLink>
			<div class="login-heading">
				<p class="ui-eyebrow">YOUR COMMUNITY, YOUR COMPANION</p>
				<h1>Come on in.</h1>
				<p>Sign in to shape the voice of your Discord community.</p>
			</div>

			<form class="login-form" @submit.prevent="logUserIn">
				<div class="ui-field">
					<label for="login-email">Email address</label>
					<input id="login-email" v-model.trim="loginDetails.email" type="email" autocomplete="email" placeholder="you@example.com" required />
				</div>
				<div class="ui-field">
					<label for="login-password">Password</label>
					<div class="password-field">
						<input id="login-password" v-model="loginDetails.password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Your password" required />
						<button class="password-toggle" type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
							<md-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</md-icon>
						</button>
					</div>
				</div>

				<div v-if="hasError" class="ui-alert" role="alert">
					<p>{{ errorMessage }}</p>
					<button v-if="canSignUp" type="button" class="inline-action" @click="signUserUp">Create an account instead</button>
				</div>

				<button class="ui-button login-submit" type="submit" :disabled="isSubmitting">
					<span>{{ isSubmitting ? 'One moment…' : 'Continue with email' }}</span>
					<md-icon>{{ isSubmitting ? 'progress_activity' : 'arrow_forward' }}</md-icon>
				</button>
			</form>

			<div class="login-divider"><span>or continue with</span></div>
			<div class="oauth-actions">
				<button class="oauth-button" type="button" @click="redirectToOAuthPage('google')">
					<span class="oauth-mark google-mark">G</span> Google
				</button>
				<button class="oauth-button" type="button" @click="redirectToOAuthPage('discord')">
					<span class="oauth-mark discord-mark"><md-icon>forum</md-icon></span> Discord
				</button>
			</div>
			<p class="login-legal">By continuing, you agree to use Bubloo responsibly in your community.</p>
		</section>

		<aside class="login-story">
			<div class="story-topline">
				<RouterLink to="/" aria-label="Bubloo home"><img src="/branding/logo.svg" alt="Bubloo" /></RouterLink>
				<span class="story-version"><span></span> A companion that fits</span>
			</div>
			<div class="story-content">
				<p class="story-label">LET YOUR COMMUNITY SET THE TONE</p>
				<h2>Every server has<br />its own <span>kind of magic.</span></h2>
				<p>Give your AI companion a personality that feels right at home — then let the conversation take it from there.</p>
				<div class="story-emblem">
					<div class="story-ring ring-a"></div>
					<div class="story-ring ring-b"></div>
					<img src="/branding/favicon.svg" alt="" />
					<span class="story-star star-a">✳</span>
					<span class="story-star star-b">✦</span>
					<span class="story-star star-c">✧</span>
				</div>
			</div>
			<p class="story-footer"><span>01</span> Personal by nature. Built for Discord.</p>
		</aside>
	</div>
</template>

<style scoped>
.login-page {
	display: grid;
	grid-template-columns: minmax(0, 0.9fr) minmax(430px, 1.1fr);
	width: min(1240px, calc(100% - 64px));
	min-height: min(760px, calc(100vh - 60px));
	margin: 30px auto;
	overflow: hidden;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-xl);
	background: var(--brand-surface);
	box-shadow: var(--shadow-panel);
}

.login-panel {
	display: flex;
	flex-direction: column;
	justify-content: center;
	padding: clamp(32px, 6vw, 82px);
}

.login-back {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	width: fit-content;
	margin-bottom: 48px;
	color: var(--brand-muted);
	font-size: 0.84rem;
	text-decoration: none;
}

.login-back:hover {
	color: var(--brand-accent);
}

.login-back md-icon {
	font-size: 18px;
}

.login-heading h1 {
	margin: 13px 0 7px;
	font-size: clamp(2.5rem, 5vw, 3.75rem);
	letter-spacing: -0.07em;
	line-height: 1.05;
}

.login-heading > p:last-child {
	margin: 0;
	color: var(--brand-muted);
}

.login-form {
	display: grid;
	gap: 19px;
	margin-top: 32px;
}

.password-field {
	position: relative;
}

.password-field input {
	padding-right: 50px;
}

.password-toggle {
	position: absolute;
	top: 50%;
	right: 8px;
	display: grid;
	width: 34px;
	height: 34px;
	place-items: center;
	border: 0;
	border-radius: 9px;
	background: transparent;
	color: var(--brand-muted);
	transform: translateY(-50%);
	cursor: pointer;
}

.password-toggle:hover {
	background: var(--brand-panel);
	color: var(--brand-text);
}

.login-submit {
	width: 100%;
	margin-top: 4px;
}

.login-submit md-icon {
	font-size: 19px;
}

.ui-alert p {
	margin: 0;
}

.inline-action {
	margin-top: 9px;
	padding: 0;
	border: 0;
	background: none;
	color: var(--brand-accent);
	font-weight: 700;
	text-decoration: underline;
	text-underline-offset: 3px;
	cursor: pointer;
}

.login-divider {
	display: flex;
	align-items: center;
	gap: 14px;
	margin: 24px 0 18px;
	color: var(--brand-faint);
	font-size: 0.78rem;
}

.login-divider::before,
.login-divider::after {
	height: 1px;
	flex: 1;
	background: var(--brand-line);
	content: "";
}

.oauth-actions {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 10px;
}

.oauth-button {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 9px;
	min-height: 48px;
	border: 1px solid var(--brand-line-strong);
	border-radius: 12px;
	background: #0a1726;
	color: var(--brand-text);
	font-size: 0.88rem;
	font-weight: 650;
	cursor: pointer;
	transition: border-color 150ms ease, background 150ms ease;
}

.oauth-button:hover {
	border-color: var(--brand-accent);
	background: var(--brand-panel);
}

.oauth-mark {
	display: grid;
	width: 23px;
	height: 23px;
	place-items: center;
	border-radius: 7px;
}

.google-mark {
	background: #f5f7fb;
	color: #4285f4;
	font-size: 0.9rem;
	font-weight: 800;
}

.discord-mark {
	background: rgb(88 101 242 / 18%);
	color: #aab1ff;
}

.discord-mark md-icon {
	font-size: 17px;
}

.login-legal {
	margin: 21px 0 0;
	color: var(--brand-faint);
	font-size: 0.73rem;
	line-height: 1.6;
	text-align: center;
}

.login-story {
	position: relative;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	overflow: hidden;
	padding: 34px;
	border-left: 1px solid var(--brand-line);
	background:
		radial-gradient(ellipse at 68% 42%, rgb(38 100 103 / 23%), transparent 48%),
		linear-gradient(145deg, #10243a, #0b1828 62%, #091523);
}

.login-story::before {
	position: absolute;
	inset: 0;
	background-image: radial-gradient(rgb(170 206 220 / 22%) 0.7px, transparent 0.7px);
	background-size: 22px 22px;
	opacity: 0.14;
	mask-image: linear-gradient(90deg, transparent, #000 45%);
	content: "";
}

.story-topline,
.story-footer,
.story-content {
	position: relative;
	z-index: 1;
}

.story-topline {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
}

.story-topline img {
	width: 128px;
}

.story-version {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	padding: 8px 11px;
	border: 1px solid rgb(144 174 200 / 18%);
	border-radius: var(--radius-pill);
	background: rgb(7 17 31 / 35%);
	color: #c5d3df;
	font-size: 0.72rem;
}

.story-version span {
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 12px rgb(119 231 207 / 60%);
}

.story-content {
	max-width: 520px;
	margin: 30px auto;
}

.story-label {
	color: var(--brand-accent);
	font-size: 0.69rem;
	font-weight: 700;
	letter-spacing: 0.16em;
}

.story-content h2 {
	margin: 16px 0;
	font-size: clamp(2.5rem, 4vw, 4.1rem);
	letter-spacing: -0.07em;
	line-height: 1.02;
}

.story-content h2 span {
	color: var(--brand-accent);
}

.story-content > p:not(.story-label) {
	max-width: 410px;
	color: #a8bbcb;
	line-height: 1.75;
}

.story-emblem {
	position: relative;
	display: grid;
	width: min(340px, 100%);
	height: 220px;
	margin: 20px auto 0;
	place-items: center;
}

.story-emblem img {
	position: relative;
	z-index: 1;
	width: 110px;
	filter: drop-shadow(0 10px 24px rgb(119 231 207 / 18%));
}

.story-ring {
	position: absolute;
	width: 250px;
	height: 130px;
	border: 1px solid rgb(119 231 207 / 21%);
	border-radius: 50%;
	transform: rotate(-24deg);
}

.ring-b {
	width: 290px;
	height: 175px;
	border-color: rgb(145 170 255 / 17%);
	transform: rotate(30deg);
}

.story-star {
	position: absolute;
	color: var(--brand-accent);
	text-shadow: 0 0 18px rgb(119 231 207 / 65%);
}

.star-a { top: 24px; right: 51px; font-size: 25px; }
.star-b { bottom: 20px; left: 36px; color: var(--brand-highlight); font-size: 20px; }
.star-c { top: 70px; left: 32px; color: #ffd27a; font-size: 15px; }

.story-footer {
	display: flex;
	gap: 10px;
	color: #9aacc0;
	font-size: 0.77rem;
}

.story-footer span {
	color: var(--brand-accent);
	font-weight: 700;
}

.login-mobile-brand {
	display: none;
}

@media (max-width: 900px) {
	.login-page {
		grid-template-columns: minmax(0, 1fr) minmax(360px, 0.9fr);
		width: calc(100% - 32px);
	}

	.login-panel {
		padding: 38px;
	}

	.login-story {
		padding: 26px;
	}

	.story-version {
		font-size: 0.64rem;
	}
}

@media (max-width: 680px) {
	.login-page {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 100vh;
		margin: 0;
		border: 0;
		border-radius: 0;
	}

	.login-mobile-brand {
		display: block;
		padding: 19px 22px 0;
	}

	.login-mobile-brand img {
		width: 122px;
	}

	.login-panel {
		padding: 28px 24px 40px;
	}

	.login-back {
		margin-bottom: 32px;
	}

	.login-heading h1 {
		font-size: 2.8rem;
	}

	.login-story {
		min-height: 350px;
		padding: 24px;
		border-top: 1px solid var(--brand-line);
		border-left: 0;
	}

	.story-topline > a {
		display: none;
	}

	.story-content {
		margin: 22px auto 5px;
	}

	.story-content h2 {
		font-size: 2.55rem;
	}

	.story-emblem {
		height: 145px;
		margin-top: 8px;
	}

	.story-emblem img {
		width: 80px;
	}

	.story-ring {
		width: 200px;
		height: 100px;
	}

	.ring-b {
		width: 230px;
		height: 130px;
	}

	.story-footer {
		margin: 15px 0 0;
	}
}
</style>
