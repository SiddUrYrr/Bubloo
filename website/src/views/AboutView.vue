<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { onMounted, onUnmounted, ref } from 'vue';
	import { RouterLink } from 'vue-router';
	import { formatUptime } from '@/utilities/uptime';

	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const currentUptime = ref('Connecting');
	let uptimeEventSource;

	onMounted(() => {
		uptimeEventSource = new EventSource(`${apiBaseUrl}/api/uptime-events/`);
		uptimeEventSource.onmessage = (event) => {
			const data = JSON.parse(event.data);
			currentUptime.value = formatUptime(data.uptime);
		};
		uptimeEventSource.onerror = () => {
			currentUptime.value = 'Unavailable';
			uptimeEventSource.close();
		};
	});

	onUnmounted(() => {
		uptimeEventSource?.close();
	});
</script>

<template>
	<div class="landing-page">
		<header class="landing-nav">
			<RouterLink to="/" class="landing-brand" aria-label="Bubloo home">
				<img src="/branding/logo.svg" alt="Bubloo" />
			</RouterLink>
			<nav aria-label="Landing page navigation">
				<a href="#product">The product</a>
				<a href="#how-it-works">How it works</a>
			</nav>
			<div class="landing-nav-actions">
				<RouterLink class="landing-signin" to="/login">Sign in</RouterLink>
				<RouterLink class="ui-button landing-nav-cta" to="/login">Get started <md-icon>arrow_forward</md-icon></RouterLink>
			</div>
		</header>

		<main class="landing-main">
			<section class="landing-hero">
				<div class="landing-copy">
					<p class="ui-eyebrow"><span class="eyebrow-mark"></span> A better kind of Discord companion</p>
					<h1>Your community.<br /><span>Your own kind<br />of AI.</span></h1>
					<p class="landing-description">
						Meet Bubloo: a thoughtful AI companion you can shape around your server, your people, and the way you talk.
					</p>
					<div class="landing-actions">
						<RouterLink class="ui-button" to="/login">Build your companion <md-icon>arrow_forward</md-icon></RouterLink>
						<a class="text-link" href="#product">Get to know Bubloo <md-icon>south_east</md-icon></a>
					</div>
					<div class="landing-proof">
						<span class="proof-icon"><md-icon>tune</md-icon></span>
						<p><strong>Made to feel like part of the room.</strong><br />Not another one-size-fits-all bot.</p>
					</div>
				</div>

				<div class="landing-art" aria-label="Bubloo adapts to your community">
					<div class="art-orbit orbit-one"></div>
					<div class="art-orbit orbit-two"></div>
					<div class="art-orb">
						<img src="/branding/favicon.svg" alt="" />
					</div>
					<div class="art-caption">
						<span class="art-caption-dot"></span>
						<div>
							<strong>A little more you.</strong>
							<span>A companion with a voice of its own.</span>
						</div>
					</div>
					<div class="art-chip chip-persona"><md-icon>psychology_alt</md-icon><span>Shaped by your community</span></div>
					<div class="art-chip chip-tools"><md-icon>handyman</md-icon><span>Helpful when you need it</span></div>
					<span class="art-spark spark-one">✳</span>
					<span class="art-spark spark-two">✦</span>
				</div>
			</section>

			<section id="product" class="product-section">
				<div class="section-heading">
					<p class="ui-eyebrow">A companion, not a template</p>
					<h2>Give your server a voice<br />that feels like <span>yours.</span></h2>
					<p>Set the tone, connect your community, and let conversations grow naturally.</p>
				</div>

				<div class="feature-grid">
					<article class="feature-card">
						<div class="feature-icon mint"><md-icon>forum</md-icon></div>
						<p class="feature-kicker">01 / PERSONALITY</p>
						<h3>Make it feel at home</h3>
						<p>Choose a name, add an avatar, and write the personality that fits your community.</p>
					</article>
					<article class="feature-card">
						<div class="feature-icon blue"><md-icon>all_inclusive</md-icon></div>
						<p class="feature-kicker">02 / CONVERSATION</p>
						<h3>Keep the thread going</h3>
						<p>Bubloo can use conversation context from your configured server to make replies feel connected.</p>
					</article>
					<article class="feature-card">
						<div class="feature-icon amber"><md-icon>extension</md-icon></div>
						<p class="feature-kicker">03 / INTEGRATIONS</p>
						<h3>Bring useful tools along</h3>
						<p>Enable optional weather and search integrations when they make sense for your server.</p>
					</article>
				</div>
			</section>

			<section id="how-it-works" class="how-section">
				<div class="how-intro">
					<p class="ui-eyebrow">Simple by design</p>
					<h2>From first hello<br />to familiar voice.</h2>
					<p>Your bot settings live in one place. Shape them at your pace and update them as your community changes.</p>
					<RouterLink class="text-link" to="/login">Create your Bubloo <md-icon>arrow_forward</md-icon></RouterLink>
				</div>
				<div class="steps-list">
					<div class="how-step">
						<span class="step-index">01</span>
						<div><h3>Give it a personality</h3><p>Start with a name, a picture, and instructions for how it should show up.</p></div>
						<md-icon>edit_note</md-icon>
					</div>
					<div class="how-step">
						<span class="step-index">02</span>
						<div><h3>Connect your server</h3><p>Set the Discord server and administrator details, then invite the bot.</p></div>
						<md-icon>hub</md-icon>
					</div>
					<div class="how-step">
						<span class="step-index">03</span>
						<div><h3>Let conversation happen</h3><p>Use your configured companion in Discord and fine-tune its settings from the dashboard.</p></div>
						<md-icon>chat_bubble</md-icon>
					</div>
				</div>
			</section>

			<section class="status-section">
				<div class="status-copy">
					<p class="ui-eyebrow">Bubloo service</p>
					<h2>Here for the<br />conversation.</h2>
					<p>See how long the current bot process has been running.</p>
				</div>
				<div class="status-card">
					<div class="status-card-top"><span class="status-light"></span><span>Latest heartbeat</span></div>
					<strong>{{ currentUptime }}</strong>
					<span class="status-caption">Service uptime</span>
				</div>
			</section>

			<section class="closing-section">
				<div class="closing-glint"></div>
				<p class="ui-eyebrow">Make it yours</p>
				<h2>Good conversations<br />start with a good fit.</h2>
				<p>Give your server a companion that feels like it belongs there.</p>
				<RouterLink class="ui-button" to="/login">Meet your Bubloo <md-icon>arrow_forward</md-icon></RouterLink>
			</section>
		</main>

		<footer class="landing-footer">
			<RouterLink to="/" class="footer-brand"><img src="/branding/favicon.svg" alt="" /> Bubloo</RouterLink>
			<span>Thoughtful AI companions for Discord communities.</span>
			<RouterLink to="/login">Open your workspace <md-icon>arrow_outward</md-icon></RouterLink>
		</footer>
	</div>
</template>

<style scoped>
.landing-page {
	--landing-width: 1180px;
	width: min(var(--landing-width), calc(100% - 64px));
	margin: 0 auto;
	color: var(--brand-text);
}

.landing-nav {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 78px;
	border-bottom: 1px solid rgb(144 174 200 / 11%);
}

.landing-brand img {
	display: block;
	width: 135px;
}

.landing-nav nav,
.landing-nav-actions {
	display: flex;
	align-items: center;
	gap: 26px;
}

.landing-nav nav a,
.landing-signin {
	color: var(--brand-muted);
	font-size: 0.88rem;
	font-weight: 600;
	text-decoration: none;
	transition: color 150ms ease;
}

.landing-nav nav a:hover,
.landing-signin:hover {
	color: var(--brand-text);
}

.landing-nav-cta {
	min-height: 40px;
	padding: 0 14px;
	font-size: 0.86rem;
}

.landing-nav-cta md-icon,
.landing-actions md-icon,
.text-link md-icon,
.landing-footer md-icon {
	font-size: 18px;
}

.landing-main {
	overflow: hidden;
}

.landing-hero {
	position: relative;
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(380px, 0.9fr);
	align-items: center;
	gap: 56px;
	min-height: 650px;
	padding: 76px 0 90px;
}

.landing-hero::before {
	position: absolute;
	top: 0;
	right: 42%;
	z-index: -1;
	width: 1px;
	height: 100%;
	background: linear-gradient(transparent, rgb(144 174 200 / 10%), transparent);
	content: "";
}

.landing-copy {
	position: relative;
	z-index: 1;
}

.landing-copy .ui-eyebrow {
	display: flex;
	align-items: center;
	gap: 10px;
}

.eyebrow-mark {
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 18px rgb(119 231 207 / 75%);
}

.landing-copy h1 {
	margin: 24px 0 22px;
	font-size: clamp(3.1rem, 5.25vw, 4.65rem);
	font-weight: 720;
	letter-spacing: -0.075em;
	line-height: 0.99;
}

.landing-copy h1 span {
	color: var(--brand-accent);
}

.landing-description {
	max-width: 520px;
	margin: 0;
	color: var(--brand-muted);
	font-size: 1.13rem;
	line-height: 1.8;
}

.landing-actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 24px;
	margin-top: 32px;
}

.text-link {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	color: var(--brand-text);
	font-size: 0.91rem;
	font-weight: 650;
	text-decoration: none;
}

.text-link:hover {
	color: var(--brand-accent);
}

.landing-proof {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-top: 56px;
	color: var(--brand-muted);
	font-size: 0.82rem;
}

.landing-proof p {
	margin: 0;
	line-height: 1.6;
}

.landing-proof strong {
	color: #d7e4ee;
	font-weight: 650;
}

.proof-icon {
	display: grid;
	width: 38px;
	height: 38px;
	place-items: center;
	border: 1px solid var(--brand-line);
	border-radius: 12px;
	background: var(--brand-surface);
	color: var(--brand-accent);
}

.proof-icon md-icon {
	font-size: 19px;
}

.landing-art {
	position: relative;
	display: grid;
	min-height: 460px;
	place-items: center;
}

.landing-art::before {
	position: absolute;
	inset: 10% 3%;
	border: 1px solid rgb(119 231 207 / 8%);
	border-radius: 50%;
	transform: rotate(-24deg);
	content: "";
}

.art-orbit {
	position: absolute;
	border: 1px solid rgb(119 231 207 / 14%);
	border-radius: 50%;
	transform: rotate(-28deg);
}

.orbit-one {
	width: 330px;
	height: 470px;
}

.orbit-two {
	width: 430px;
	height: 350px;
	border-color: rgb(145 170 255 / 13%);
	transform: rotate(38deg);
}

.art-orb {
	position: relative;
	display: grid;
	width: 210px;
	height: 210px;
	place-items: center;
	border: 1px solid rgb(119 231 207 / 34%);
	border-radius: 38% 62% 56% 44% / 47% 42% 58% 53%;
	background:
		radial-gradient(circle at 34% 25%, rgb(119 231 207 / 17%), transparent 58%),
		linear-gradient(145deg, #10293b, #0b1828 72%);
	box-shadow: 0 0 0 15px rgb(119 231 207 / 3%), 0 24px 90px rgb(0 0 0 / 45%);
	animation: float 7s ease-in-out infinite;
}

.art-orb img {
	width: 134px;
	filter: drop-shadow(0 14px 28px rgb(119 231 207 / 15%));
}

.art-caption {
	position: absolute;
	right: 2%;
	bottom: 4%;
	display: flex;
	align-items: flex-start;
	gap: 12px;
	width: 275px;
	padding: 18px;
	border: 1px solid var(--brand-line);
	border-radius: 16px;
	background: rgb(12 25 41 / 92%);
	box-shadow: var(--shadow-floating);
	backdrop-filter: blur(14px);
}

.art-caption-dot {
	width: 9px;
	height: 9px;
	margin-top: 5px;
	flex: 0 0 9px;
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 14px rgb(119 231 207 / 68%);
}

.art-caption div {
	display: grid;
	gap: 4px;
}

.art-caption strong {
	font-size: 0.92rem;
}

.art-caption span:last-child {
	color: var(--brand-muted);
	font-size: 0.78rem;
}

.art-chip {
	position: absolute;
	display: inline-flex;
	align-items: center;
	gap: 8px;
	padding: 10px 13px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-pill);
	background: #0c1929;
	color: #d4dfeb;
	font-size: 0.76rem;
	box-shadow: 0 10px 30px rgb(0 0 0 / 22%);
}

.art-chip md-icon {
	color: var(--brand-accent);
	font-size: 17px;
}

.chip-persona {
	top: 14%;
	left: 2%;
}

.chip-tools {
	right: 0;
	top: 34%;
}

.art-spark {
	position: absolute;
	color: var(--brand-accent);
	text-shadow: 0 0 22px rgb(119 231 207 / 65%);
}

.spark-one {
	top: 11%;
	right: 20%;
	font-size: 25px;
}

.spark-two {
	bottom: 24%;
	left: 12%;
	color: var(--brand-highlight);
	font-size: 18px;
}

.product-section,
.how-section,
.status-section,
.closing-section {
	border-top: 1px solid rgb(144 174 200 / 12%);
}

.product-section {
	padding: 96px 0 104px;
}

.section-heading {
	max-width: 670px;
	margin: 0 auto 48px;
	text-align: center;
}

.section-heading h2,
.how-intro h2,
.status-copy h2,
.closing-section h2 {
	margin: 16px 0;
	font-size: clamp(2.2rem, 4vw, 3.65rem);
	font-weight: 700;
	letter-spacing: -0.06em;
	line-height: 1.06;
}

.section-heading h2 span {
	color: var(--brand-accent);
}

.section-heading > p:last-child,
.how-intro > p:not(.ui-eyebrow),
.status-copy > p:not(.ui-eyebrow),
.closing-section > p:not(.ui-eyebrow) {
	color: var(--brand-muted);
	line-height: 1.75;
}

.feature-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 16px;
}

.feature-card {
	min-height: 250px;
	padding: 28px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-lg);
	background:
		linear-gradient(145deg, rgb(255 255 255 / 2%), transparent 50%),
		var(--brand-surface);
	transition: transform 180ms var(--ease-standard), border-color 180ms var(--ease-standard), background 180ms var(--ease-standard);
}

.feature-card:hover {
	transform: translateY(-4px);
	border-color: rgb(119 231 207 / 40%);
	background-color: #102135;
}

.feature-icon {
	display: grid;
	width: 46px;
	height: 46px;
	place-items: center;
	border: 1px solid rgb(119 231 207 / 18%);
	border-radius: 14px;
}

.feature-icon md-icon {
	font-size: 22px;
}

.feature-icon.mint {
	background: rgb(119 231 207 / 9%);
	color: var(--brand-accent);
}

.feature-icon.blue {
	border-color: rgb(145 170 255 / 20%);
	background: rgb(145 170 255 / 9%);
	color: var(--brand-highlight);
}

.feature-icon.amber {
	border-color: rgb(255 210 122 / 20%);
	background: rgb(255 210 122 / 8%);
	color: #ffd27a;
}

.feature-kicker {
	margin: 23px 0 8px;
	color: var(--brand-faint);
	font-size: 0.68rem;
	font-weight: 700;
	letter-spacing: 0.11em;
}

.feature-card h3,
.how-step h3 {
	margin: 0 0 8px;
	font-size: 1.12rem;
	letter-spacing: -0.02em;
}

.feature-card > p:last-child,
.how-step p {
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.91rem;
	line-height: 1.7;
}

.how-section {
	display: grid;
	grid-template-columns: 0.85fr 1.15fr;
	gap: 90px;
	padding: 96px 0;
}

.how-intro {
	max-width: 420px;
}

.how-intro .text-link {
	margin-top: 18px;
	color: var(--brand-accent);
}

.steps-list {
	border-top: 1px solid var(--brand-line);
}

.how-step {
	display: grid;
	grid-template-columns: 45px minmax(0, 1fr) 25px;
	align-items: center;
	gap: 18px;
	padding: 24px 0;
	border-bottom: 1px solid var(--brand-line);
}

.step-index {
	align-self: start;
	padding-top: 2px;
	color: var(--brand-accent);
	font-size: 0.76rem;
	font-weight: 700;
	letter-spacing: 0.08em;
}

.how-step > md-icon {
	color: var(--brand-faint);
}

.status-section {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 32px;
	padding: 76px 0;
}

.status-copy h2 {
	margin-bottom: 10px;
}

.status-card {
	display: grid;
	gap: 8px;
	width: min(390px, 100%);
	padding: 24px;
	border: 1px solid var(--brand-line);
	border-radius: var(--radius-lg);
	background:
		radial-gradient(ellipse at 100% 0, rgb(119 231 207 / 9%), transparent 54%),
		var(--brand-surface);
}

.status-card-top {
	display: flex;
	align-items: center;
	gap: 9px;
	color: var(--brand-muted);
	font-size: 0.82rem;
}

.status-light {
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--brand-accent);
	box-shadow: 0 0 12px rgb(119 231 207 / 55%);
}

.status-card strong {
	margin-top: 7px;
	color: var(--brand-text);
	font-size: clamp(1.7rem, 4vw, 2.6rem);
	letter-spacing: -0.06em;
}

.status-caption {
	color: var(--brand-faint);
	font-size: 0.78rem;
}

.closing-section {
	position: relative;
	overflow: hidden;
	margin: 20px 0 80px;
	padding: 76px 24px;
	border: 1px solid rgb(119 231 207 / 18%);
	border-radius: var(--radius-xl);
	background:
		radial-gradient(ellipse at 50% 0, rgb(119 231 207 / 12%), transparent 56%),
		var(--brand-surface);
	text-align: center;
}

.closing-section h2 {
	position: relative;
	margin: 16px 0;
}

.closing-section > p:not(.ui-eyebrow) {
	position: relative;
	margin: 0 auto 26px;
}

.closing-section .ui-button {
	position: relative;
}

.closing-glint {
	position: absolute;
	top: -160px;
	left: calc(50% - 200px);
	width: 400px;
	height: 280px;
	border-radius: 50%;
	background: rgb(119 231 207 / 7%);
	filter: blur(50px);
}

.landing-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20px;
	padding: 22px 0 28px;
	border-top: 1px solid rgb(144 174 200 / 11%);
	color: var(--brand-faint);
	font-size: 0.8rem;
}

.footer-brand,
.landing-footer > a:last-child {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	color: var(--brand-muted);
	font-weight: 650;
	text-decoration: none;
}

.footer-brand img {
	width: 23px;
	height: 23px;
}

.landing-footer > a:last-child:hover {
	color: var(--brand-accent);
}

@keyframes float {
	0%, 100% { transform: translateY(0) rotate(-5deg); }
	50% { transform: translateY(-9px) rotate(3deg); }
}

@media (max-width: 900px) {
	.landing-page {
		width: calc(100% - 40px);
	}

	.landing-hero {
		grid-template-columns: minmax(0, 1fr) minmax(290px, 0.8fr);
		gap: 22px;
		min-height: 590px;
	}

	.landing-copy h1 {
		font-size: clamp(3rem, 5.2vw, 4.35rem);
	}

	.landing-art {
		transform: scale(0.88);
	}

	.how-section {
		gap: 48px;
	}
}

@media (max-width: 680px) {
	.landing-page {
		width: calc(100% - 32px);
	}

	.landing-nav {
		height: 68px;
	}

	.landing-brand img {
		width: 114px;
	}

	.landing-nav nav {
		display: none;
	}

	.landing-nav-actions {
		gap: 12px;
	}

	.landing-signin {
		font-size: 0.82rem;
	}

	.landing-nav-cta {
		min-height: 38px;
		padding: 0 11px;
		font-size: 0.78rem;
	}

	.landing-hero {
		grid-template-columns: 1fr;
		gap: 8px;
		min-height: 0;
		padding: 68px 0 55px;
	}

	.landing-copy h1 {
		margin: 20px 0;
		font-size: clamp(2.85rem, 12vw, 4rem);
	}

	.landing-description {
		font-size: 1rem;
	}

	.landing-actions {
		align-items: flex-start;
		flex-direction: column;
		gap: 18px;
		margin-top: 25px;
	}

	.landing-proof {
		margin-top: 32px;
	}

	.landing-art {
		min-height: 355px;
		margin: 8px -15px 0;
		transform: scale(0.85);
	}

	.orbit-one {
		width: 280px;
		height: 370px;
	}

	.orbit-two {
		width: 350px;
		height: 300px;
	}

	.art-orb {
		width: 175px;
		height: 175px;
	}

	.art-orb img {
		width: 112px;
	}

	.art-caption {
		right: 1%;
		bottom: 2%;
		width: 245px;
	}

	.chip-persona {
		left: -1%;
	}

	.chip-tools {
		right: 0;
	}

	.product-section,
	.how-section {
		padding: 68px 0;
	}

	.section-heading {
		margin-bottom: 30px;
		text-align: left;
	}

	.feature-grid {
		grid-template-columns: 1fr;
		gap: 12px;
	}

	.feature-card {
		min-height: 0;
		padding: 23px;
	}

	.feature-kicker {
		margin-top: 17px;
	}

	.how-section {
		grid-template-columns: 1fr;
		gap: 30px;
	}

	.status-section {
		align-items: stretch;
		flex-direction: column;
		padding: 64px 0;
	}

	.status-card {
		width: 100%;
	}

	.closing-section {
		margin: 12px 0 56px;
		padding: 58px 20px;
		text-align: left;
	}

	.closing-section .ui-eyebrow,
	.closing-section h2,
	.closing-section > p:not(.ui-eyebrow) {
		text-align: left;
	}

	.landing-footer {
		align-items: flex-start;
		flex-direction: column;
		gap: 11px;
	}
}
</style>
