import { AbstractInputSuggest, App, TFile } from 'obsidian';

export class ImageSuggest extends AbstractInputSuggest<TFile> {
	private inputEl: HTMLInputElement;

	constructor(app: App, inputEl: HTMLInputElement) {
		super(app, inputEl);
		this.inputEl = inputEl;
	}

	getSuggestions(query: string): TFile[] {
		const files = this.app.vault.getFiles();
		const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'];

		const imageFiles = files.filter(file => {
			const ext = file.extension.toLowerCase();
			return imageExtensions.includes(ext);
		});

		if (!query) {
			return imageFiles.slice(0, 20);
		}

		const lowerQuery = query.toLowerCase();
		return imageFiles
			.filter(file => file.path.toLowerCase().includes(lowerQuery))
			.slice(0, 20);
	}

	renderSuggestion(file: TFile, el: HTMLElement): void {
		el.addClass('echo-image-suggestion');

		const container = el.createDiv({ cls: 'echo-image-suggestion-container' });

		// 이미지 미리보기
		const preview = container.createDiv({ cls: 'echo-image-preview' });
		const img = preview.createEl('img');
		img.src = this.app.vault.getResourcePath(file);

		// 파일 경로
		const text = container.createDiv({ cls: 'echo-image-text' });
		text.createDiv({ cls: 'echo-image-name', text: file.name });
		text.createDiv({ cls: 'echo-image-path', text: file.parent?.path || '' });
	}

	selectSuggestion(file: TFile): void {
		this.inputEl.value = file.path;
		this.inputEl.trigger('input');
		this.close();
	}
}
