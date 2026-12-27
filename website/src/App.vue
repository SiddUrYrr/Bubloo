<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { RouterView, RouterLink } from 'vue-router';
	import '@material/web/iconbutton/outlined-icon-button.js';
	import '@material/web/icon/icon.js';

	import { useUiStore } from './stores/ui';
	import logout from './utilities/logout';

	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const uiStore = useUiStore();

	function triggerOpenAccountPanel() {
		uiStore.triggerAccountPanel();
	}
</script>

<template>
	<header v-if="$route.name === 'dashboard'" class="app-header">
		<RouterLink to="/dashboard" class="app-header-brand" aria-label="Bubloo dashboard">
			<img src="/branding/logo.svg" class="app-header-logo" alt="Bubloo" />
		</RouterLink>

		<div class="app-header-actions">
			<md-outlined-icon-button
				class="app-header-icon"
				aria-label="Account settings"
				title="Account settings"
				@click="triggerOpenAccountPanel">
				<md-icon>manage_accounts</md-icon>
			</md-outlined-icon-button>
			<button class="app-header-action" type="button" @click="logout(apiBaseUrl)">
				<md-icon>logout</md-icon>
				<span class="action-label">Sign out</span>
			</button>
		</div>
	</header>

	<main>
		<RouterView />
	</main>

	<footer v-if="$route.name === 'dashboard'" class="app-footer">
		<p>Bubloo gives every Discord community room for its own voice.</p>
	</footer>
</template>
