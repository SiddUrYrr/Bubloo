<script setup>
	// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
	import { ref, watch } from 'vue';
	import { vibrate } from '@/utilities/vibrate';

	const props = defineProps({
		showAccountDialog: Boolean,
		userAccount: Object
	});

	const emit = defineEmits(['closeAccountDialog']);
	const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
	const accountToEdit = ref(null);
	const showOldPassword = ref(false);
	const showNewPassword = ref(false);
	const errorToDisplay = ref('');
	const isSaving = ref(false);
	const isDeleting = ref(false);

	watch(
		() => props.userAccount,
		(userAccount) => {
			accountToEdit.value = userAccount ? { ...userAccount } : null;
		},
		{ deep: true, immediate: true }
	);

	async function editAccount() {
		vibrate([10]);
		errorToDisplay.value = '';
		if (!accountToEdit.value || isSaving.value) return;
		isSaving.value = true;

		try {
			const response = await fetch(`${apiBaseUrl}/api/user/edit/`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(accountToEdit.value),
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (response.ok) {
				closeAccountDialog();
			} else {
				errorToDisplay.value = responseJson.message || 'We could not save your account changes.';
			}
		} catch (error) {
			console.error('Error editing account:', error);
			errorToDisplay.value = 'We could not reach Bubloo. Check your connection and try again.';
		} finally {
			isSaving.value = false;
		}
	}

	async function deleteAccount() {
		vibrate([10]);
		if (!window.confirm('Do you wish to delete your account and all your bots? This action cannot be undone.')) return;
		errorToDisplay.value = '';
		isDeleting.value = true;

		try {
			const response = await fetch(`${apiBaseUrl}/api/user/delete/`, {
				method: 'DELETE',
				credentials: 'include'
			});
			const responseJson = await response.json();

			if (response.ok) {
				closeAccountDialog();
				window.location.href = '/login';
			} else {
				errorToDisplay.value = responseJson.message || 'We could not delete your account.';
			}
		} catch (error) {
			console.error('Error deleting account:', error);
			errorToDisplay.value = 'We could not reach Bubloo. Check your connection and try again.';
		} finally {
			isDeleting.value = false;
		}
	}

	function closeAccountDialog() {
		errorToDisplay.value = '';
		showOldPassword.value = false;
		showNewPassword.value = false;
		emit('closeAccountDialog');
	}
</script>

<template>
	<div v-if="showAccountDialog && accountToEdit" class="dialog-backdrop" @click.self="closeAccountDialog">
		<section class="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title">
			<header class="account-dialog-header">
				<div class="account-heading-mark"><md-icon>manage_accounts</md-icon></div>
				<div><p class="ui-eyebrow">YOUR PROFILE</p><h2 id="account-dialog-title">Account settings</h2></div>
				<button class="icon-close" type="button" aria-label="Close account settings" @click="closeAccountDialog"><md-icon>close</md-icon></button>
			</header>

			<form class="account-form" @submit.prevent="editAccount">
				<div class="account-form-section">
					<div class="account-section-heading"><h3>General</h3><p>Manage the details connected to your Bubloo account.</p></div>
					<div class="account-fields">
						<div class="ui-field">
							<label for="account-id">Account ID</label>
							<input id="account-id" v-model="accountToEdit.id" readonly />
						</div>
						<div class="ui-field">
							<label for="account-email">Email address</label>
							<input id="account-email" v-model.trim="accountToEdit.email" type="email" autocomplete="email" />
						</div>
					</div>
				</div>

				<div class="account-form-section">
					<div class="account-section-heading"><h3>Change password</h3><p>Leave both fields empty to keep your current password.</p></div>
					<div class="account-fields">
						<div class="ui-field">
							<label for="old-password">Current password</label>
							<div class="password-field">
								<input id="old-password" v-model="accountToEdit.old_password" :type="showOldPassword ? 'text' : 'password'" autocomplete="current-password" />
								<button type="button" :aria-label="showOldPassword ? 'Hide current password' : 'Show current password'" @click="showOldPassword = !showOldPassword"><md-icon>{{ showOldPassword ? 'visibility_off' : 'visibility' }}</md-icon></button>
							</div>
						</div>
						<div class="ui-field">
							<label for="new-password">New password</label>
							<div class="password-field">
								<input id="new-password" v-model="accountToEdit.new_password" :type="showNewPassword ? 'text' : 'password'" autocomplete="new-password" />
								<button type="button" :aria-label="showNewPassword ? 'Hide new password' : 'Show new password'" @click="showNewPassword = !showNewPassword"><md-icon>{{ showNewPassword ? 'visibility_off' : 'visibility' }}</md-icon></button>
							</div>
						</div>
					</div>
				</div>

				<div class="danger-zone">
					<div class="danger-heading"><span><md-icon>warning</md-icon></span><div><h3>Danger zone</h3><p>Deleting your account also removes all associated bot configurations.</p></div></div>
					<button class="ui-button ui-button-danger" type="button" :disabled="isDeleting" @click="deleteAccount">
						<md-icon>delete_forever</md-icon>{{ isDeleting ? 'Deleting…' : 'Delete account' }}
					</button>
				</div>

				<div v-if="errorToDisplay" class="ui-alert" role="alert">{{ errorToDisplay }}</div>

				<footer class="account-actions">
					<button class="ui-button ui-button-quiet" type="button" @click="closeAccountDialog">Cancel</button>
					<button class="ui-button" type="submit" :disabled="isSaving">
						<md-icon>{{ isSaving ? 'progress_activity' : 'check' }}</md-icon>{{ isSaving ? 'Saving…' : 'Save changes' }}
					</button>
				</footer>
			</form>
		</section>
	</div>
</template>

<style scoped>
.dialog-backdrop {
	position: fixed;
	inset: 0;
	z-index: 1001;
	display: grid;
	place-items: center;
	padding: 24px;
	background: rgb(2 8 15 / 78%);
	backdrop-filter: blur(9px);
}

.account-dialog {
	display: flex;
	flex-direction: column;
	width: min(680px, 100%);
	max-height: min(760px, calc(100vh - 48px));
	overflow: hidden;
	border: 1px solid var(--brand-line-strong);
	border-radius: 21px;
	background: var(--brand-surface);
	box-shadow: 0 34px 100px rgb(0 0 0 / 55%);
}

.account-dialog-header {
	display: flex;
	align-items: center;
	gap: 13px;
	padding: 21px 25px;
	border-bottom: 1px solid var(--brand-line);
	background: linear-gradient(110deg, rgb(119 231 207 / 5%), transparent 58%);
}

.account-heading-mark {
	display: grid;
	width: 45px;
	height: 45px;
	flex: 0 0 45px;
	place-items: center;
	border: 1px solid rgb(119 231 207 / 19%);
	border-radius: 14px;
	background: rgb(119 231 207 / 7%);
	color: var(--brand-accent);
}

.account-heading-mark md-icon {
	font-size: 21px;
}

.account-dialog-header .ui-eyebrow {
	font-size: 0.62rem;
}

.account-dialog-header h2 {
	margin: 3px 0 0;
	font-size: 1.3rem;
	letter-spacing: -0.04em;
}

.icon-close {
	display: grid;
	width: 39px;
	height: 39px;
	margin-left: auto;
	place-items: center;
	border: 1px solid var(--brand-line);
	border-radius: 11px;
	background: #0a1726;
	color: var(--brand-muted);
	cursor: pointer;
}

.icon-close:hover {
	color: var(--brand-text);
}

.account-form {
	display: grid;
	gap: 20px;
	overflow: auto;
	padding: 24px 25px;
}

.account-form-section {
	display: grid;
	gap: 15px;
}

.account-section-heading h3,
.danger-heading h3 {
	margin: 0;
	font-size: 0.96rem;
}

.account-section-heading p,
.danger-heading p {
	margin: 4px 0 0;
	color: var(--brand-muted);
	font-size: 0.78rem;
	line-height: 1.55;
}

.account-fields {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 14px;
}

.password-field {
	position: relative;
}

.password-field input {
	padding-right: 47px;
}

.password-field button {
	position: absolute;
	top: 50%;
	right: 6px;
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

.password-field button:hover {
	background: var(--brand-panel);
	color: var(--brand-text);
}

.password-field button md-icon {
	font-size: 18px;
}

.danger-zone {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 18px;
	padding: 16px;
	border: 1px solid rgb(255 154 154 / 22%);
	border-radius: 14px;
	background: rgb(255 154 154 / 5%);
}

.danger-heading {
	display: flex;
	align-items: flex-start;
	gap: 10px;
}

.danger-heading > span {
	display: grid;
	width: 32px;
	height: 32px;
	flex: 0 0 32px;
	place-items: center;
	border-radius: 10px;
	background: rgb(255 154 154 / 9%);
	color: var(--brand-danger);
}

.danger-heading md-icon {
	font-size: 18px;
}

.danger-zone .ui-button {
	min-height: 38px;
	flex: 0 0 auto;
	padding: 0 12px;
	font-size: 0.76rem;
}

.danger-zone .ui-button md-icon {
	font-size: 17px;
}

.account-actions {
	display: flex;
	justify-content: flex-end;
	gap: 9px;
	padding-top: 16px;
	border-top: 1px solid var(--brand-line);
}

.account-actions .ui-button {
	min-height: 42px;
}

@media (max-width: 600px) {
	.dialog-backdrop {
		align-items: end;
		padding: 0;
	}

	.account-dialog {
		width: 100%;
		max-height: 93dvh;
		border-right: 0;
		border-bottom: 0;
		border-left: 0;
		border-radius: 20px 20px 0 0;
	}

	.account-dialog-header {
		padding: 16px 18px;
	}

	.account-form {
		padding: 19px 18px max(16px, env(safe-area-inset-bottom));
	}

	.account-fields {
		grid-template-columns: 1fr;
	}

	.danger-zone {
		align-items: flex-start;
		flex-direction: column;
	}
}
</style>
