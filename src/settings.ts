import { App, PluginSettingTab, Setting } from 'obsidian';
import EchoPlugin from './main';
import { DEFAULT_SETTINGS } from './types';
import type { EchoSettings } from './types';
import { ImageSuggest } from './suggest';

export { DEFAULT_SETTINGS };
export type { EchoSettings };

export class EchoSettingTab extends PluginSettingTab {
	plugin: EchoPlugin;

	constructor(app: App, plugin: EchoPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'Echo Settings' });

		// 날짜 표시 형식
		new Setting(containerEl)
			.setName('Date format')
			.setDesc('How to display dates in echo comments')
			.addDropdown(dropdown => dropdown
				.addOption('absolute', 'Absolute (2024-01-15)')
				.addOption('relative', 'Relative (1 year ago)')
				.addOption('both', 'Both (2024-01-15 · 1 year ago)')
				.setValue(this.plugin.settings.dateFormat)
				.onChange(async (value) => {
					this.plugin.settings.dateFormat = value as EchoSettings['dateFormat'];
					await this.plugin.saveSettings();
				}));

		// 프로필 섹션
		containerEl.createEl('h3', { text: 'Profiles' });
		containerEl.createEl('p', {
			text: 'Manage your echo profiles. Profile ID starting with "me" will be displayed on the right side in chat mode.',
			cls: 'setting-item-description'
		});

		// 기존 프로필 표시
		const profilesContainer = containerEl.createDiv('echo-profiles-container');
		this.renderProfiles(profilesContainer);

		// 새 프로필 추가
		new Setting(containerEl)
			.setName('Add new profile')
			.addText(text => text
				.setPlaceholder('Profile ID (e.g., friend)')
				.onChange(() => { }))
			.addButton(button => button
				.setButtonText('Add')
				.onClick(async () => {
					const input = containerEl.querySelector('.echo-profiles-container + .setting-item input') as HTMLInputElement;
					const profileId = input?.value?.trim();
					if (profileId && !this.plugin.settings.profiles[profileId]) {
						this.plugin.settings.profiles[profileId] = {};
						await this.plugin.saveSettings();
						input.value = '';
						this.renderProfiles(profilesContainer);
					}
				}));
	}

	renderProfiles(container: HTMLElement): void {
		container.empty();

		Object.entries(this.plugin.settings.profiles).forEach(([id, profile]) => {
			const setting = new Setting(container)
				.setName(`@${id}`)
				.setDesc(this.getProfileDesc(profile))
				.addText(text => text
					.setPlaceholder('Display name')
					.setValue(profile.name || '')
					.onChange(async (value) => {
						const currentProfile = this.plugin.settings.profiles[id];
						if (currentProfile) {
							currentProfile.name = value || undefined;
							await this.plugin.saveSettings();
						}
					}))
				.addText(text => {
					text
						.setPlaceholder('Avatar image path')
						.setValue(profile.avatar || '')
						.onChange(async (value) => {
							const currentProfile = this.plugin.settings.profiles[id];
							if (currentProfile) {
								currentProfile.avatar = value || undefined;
								await this.plugin.saveSettings();
							}
						});
					// 이미지 서제스트 연결
					new ImageSuggest(this.app, text.inputEl);
				});

			// me 프로필은 삭제 불가
			if (id !== 'me') {
				setting.addButton(button => button
					.setButtonText('Delete')
					.setWarning()
					.onClick(async () => {
						delete this.plugin.settings.profiles[id];
						await this.plugin.saveSettings();
						this.renderProfiles(container);
					}));
			}
		});
	}

	getProfileDesc(profile: { name?: string; avatar?: string }): string {
		const parts: string[] = [];
		if (profile.name) parts.push(`Name: ${profile.name}`);
		if (profile.avatar) parts.push(`Avatar: ${profile.avatar}`);
		return parts.length > 0 ? parts.join(' | ') : 'No display name or avatar set';
	}
}
