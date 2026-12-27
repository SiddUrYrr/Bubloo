<script setup>
// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
const props = defineProps({
	loadingText: String,
	loaderColor: String
});
</script>

<template>
	<div class="loader-wrapper" role="status" aria-live="polite">
		<div class="loader-mark" :style="{ '--loader-color': props.loaderColor || 'var(--brand-accent)' }">
			<img src="/branding/favicon.svg" alt="" />
			<span></span>
		</div>
		<p class="loader-text">{{ props.loadingText || 'Getting things ready…' }}</p>
	</div>
</template>

<style scoped>
.loader-wrapper {
	display: flex;
	align-items: center;
	flex-direction: column;
	gap: 15px;
}

.loader-mark {
	position: relative;
	display: grid;
	width: 70px;
	height: 70px;
	place-items: center;
}

.loader-mark img {
	position: relative;
	z-index: 1;
	width: 43px;
}

.loader-mark span {
	position: absolute;
	inset: 0;
	border: 1px solid color-mix(in srgb, var(--loader-color) 45%, transparent);
	border-top-color: transparent;
	border-radius: 50%;
	animation: orbit 1s linear infinite;
}

.loader-text {
	margin: 0;
	color: var(--brand-muted);
	font-size: 0.88rem;
	text-align: center;
}

@keyframes orbit {
	to { transform: rotate(360deg); }
}
</style>
