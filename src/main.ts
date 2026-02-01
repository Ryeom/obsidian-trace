import { Editor, MarkdownView, Menu, Plugin, WorkspaceLeaf } from 'obsidian';
import { EchoSettings, DEFAULT_SETTINGS } from './types';
import { EchoSettingTab } from './settings';
import { createPostProcessor } from './echo-processor';

export default class EchoPlugin extends Plugin {
	settings: EchoSettings;

	async onload() {
		await this.loadSettings();

		// Echo callout 렌더링 등록
		this.registerMarkdownPostProcessor(createPostProcessor(this.settings, this.app));

		// 커맨드: Add Echo (로그형)
		this.addCommand({
			id: 'add-echo',
			name: 'Add echo comment (log)',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				const today = new Date().toISOString().split('T')[0];
				const template = `\n> [!echo] @me ${today}\n> \n`;
				const cursor = editor.getCursor();
				editor.replaceRange(template, cursor);
				// 커서를 내용 입력 위치로 이동
				editor.setCursor({
					line: cursor.line + 2,
					ch: 2
				});
			}
		});

		// 커맨드: Add Echo Chat (대화형)
		this.addCommand({
			id: 'add-echo-chat',
			name: 'Add echo comment (chat)',
			editorCallback: (editor: Editor, view: MarkdownView) => {
				const today = new Date().toISOString().split('T')[0];
				const template = `\n> [!echo-chat] @me ${today}\n> \n`;
				const cursor = editor.getCursor();
				editor.replaceRange(template, cursor);
				editor.setCursor({
					line: cursor.line + 2,
					ch: 2
				});
			}
		});

		// 설정 탭 추가
		this.addSettingTab(new EchoSettingTab(this.app, this));

		// 우클릭 메뉴 등록
		this.registerEvent(
			this.app.workspace.on('editor-menu', (menu: Menu, editor: Editor, view: MarkdownView) => {
				const today = new Date().toISOString().split('T')[0];

				menu.addItem((item) => {
					item
						.setTitle('Add Echo (log)')
						.setIcon('message-circle')
						.onClick(() => {
							const template = `\n> [!echo] @me ${today}\n> \n`;
							const cursor = editor.getCursor();
							editor.replaceRange(template, cursor);
							editor.setCursor({
								line: cursor.line + 2,
								ch: 2
							});
						});
				});

				menu.addItem((item) => {
					item
						.setTitle('Add Echo (chat)')
						.setIcon('messages-square')
						.onClick(() => {
							const template = `\n> [!echo-chat] @me ${today}\n> \n`;
							const cursor = editor.getCursor();
							editor.replaceRange(template, cursor);
							editor.setCursor({
								line: cursor.line + 2,
								ch: 2
							});
						});
				});
			})
		);
	}

	onunload() {
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<EchoSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.refreshAllMarkdownViews();
	}

	refreshAllMarkdownViews() {
		this.app.workspace.iterateAllLeaves((leaf: WorkspaceLeaf) => {
			if (leaf.view instanceof MarkdownView) {
				// Reading view 새로고침
				leaf.view.previewMode.rerender(true);

				// Live Preview 새로고침 - 에디터 상태 재설정
				const editor = leaf.view.editor;
				if (editor) {
					const cursor = editor.getCursor();
					const scroll = editor.getScrollInfo();
					editor.setValue(editor.getValue());
					editor.setCursor(cursor);
					editor.scrollTo(scroll.left, scroll.top);
				}
			}
		});
	}
}
