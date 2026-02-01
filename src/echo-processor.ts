import { App, MarkdownPostProcessorContext } from 'obsidian';
import { EchoSettings, ParsedEcho } from './types';

const ECHO_CALLOUT_REGEX = /^\[!echo(-chat)?\]\s*(@[\w\-가-힣]+)?\s*(\d{4}-\d{2}-\d{2})?$/i;

export function parseEchoHeader(header: string): ParsedEcho | null {
	const match = header.match(ECHO_CALLOUT_REGEX);
	if (!match) return null;

	const isChat = match[1] === '-chat';
	const profileId = match[2] ? match[2].substring(1) : 'me'; // @ 제거
	const date = match[3] || null;
	const isMe = profileId.toLowerCase().startsWith('me');

	return {
		type: isChat ? 'echo-chat' : 'echo',
		profileId,
		date,
		content: '',
		isMe
	};
}

export function getDisplayName(profileId: string, settings: EchoSettings): string {
	const profile = settings.profiles[profileId];
	if (profile?.name) {
		return profile.name;
	}
	return profileId;
}

export function formatDate(dateStr: string, format: EchoSettings['dateFormat']): string {
	if (!dateStr) return '';

	const date = new Date(dateStr);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

	const relativeDate = getRelativeDate(diffDays);
	const absoluteDate = dateStr;

	switch (format) {
		case 'relative':
			return relativeDate;
		case 'both':
			return `${absoluteDate} (${relativeDate})`;
		case 'absolute':
		default:
			return absoluteDate;
	}
}

function getRelativeDate(diffDays: number): string {
	if (diffDays < 0) {
		return `${Math.abs(diffDays)}일 후`;
	} else if (diffDays === 0) {
		return '오늘';
	} else if (diffDays === 1) {
		return '어제';
	} else if (diffDays < 7) {
		return `${diffDays}일 전`;
	} else if (diffDays < 30) {
		const weeks = Math.floor(diffDays / 7);
		return `${weeks}주 전`;
	} else if (diffDays < 365) {
		const months = Math.floor(diffDays / 30);
		return `${months}개월 전`;
	} else {
		const years = Math.floor(diffDays / 365);
		return `${years}년 전`;
	}
}

export function createEchoElement(parsed: ParsedEcho, settings: EchoSettings, app?: App): HTMLElement {
	const container = document.createElement('div');
	container.classList.add('echo-container');
	container.classList.add(`echo-${parsed.type}`);

	if (parsed.type === 'echo-chat') {
		container.classList.add(parsed.isMe ? 'echo-chat-right' : 'echo-chat-left');
	}

	// 헤더 (프로필 + 날짜)
	const header = document.createElement('div');
	header.classList.add('echo-header');

	// 아바타
	const avatar = document.createElement('div');
	avatar.classList.add('echo-avatar');
	avatar.textContent = getDisplayName(parsed.profileId, settings).charAt(0).toUpperCase();

	const profile = settings.profiles[parsed.profileId];
	if (profile?.avatar && app) {
		// Vault 내 이미지 경로를 리소스 URL로 변환
		const avatarFile = app.vault.getAbstractFileByPath(profile.avatar);
		if (avatarFile) {
			const resourcePath = app.vault.getResourcePath(avatarFile as any);
			avatar.style.backgroundImage = `url('${resourcePath}')`;
			avatar.style.backgroundSize = 'cover';
			avatar.textContent = '';
		}
	}

	// 이름 + 날짜
	const meta = document.createElement('div');
	meta.classList.add('echo-meta');

	const name = document.createElement('span');
	name.classList.add('echo-name');
	name.textContent = getDisplayName(parsed.profileId, settings);

	meta.appendChild(name);

	if (parsed.date) {
		const date = document.createElement('span');
		date.classList.add('echo-date');
		date.textContent = formatDate(parsed.date, settings.dateFormat);
		meta.appendChild(date);
	}

	header.appendChild(avatar);
	header.appendChild(meta);

	container.appendChild(header);

	// 콘텐츠 영역 (나중에 채워짐)
	const content = document.createElement('div');
	content.classList.add('echo-content');
	container.appendChild(content);

	return container;
}

export function processEchoCallout(
	calloutEl: HTMLElement,
	settings: EchoSettings,
	app?: App
): void {
	// Obsidian callout 구조: .callout > .callout-title + .callout-content
	const titleEl = calloutEl.querySelector('.callout-title-inner');
	const contentEl = calloutEl.querySelector('.callout-content');

	if (!titleEl) return;

	const headerText = titleEl.textContent || '';

	// [!echo] 또는 [!echo-chat] 타입 확인
	const calloutType = calloutEl.getAttribute('data-callout');
	if (calloutType !== 'echo' && calloutType !== 'echo-chat') return;

	// 헤더 파싱 (title에서 @id와 날짜 추출)
	const fullHeader = `[!${calloutType}] ${headerText}`;
	const parsed = parseEchoHeader(fullHeader);

	if (!parsed) return;

	// 커스텀 UI 생성
	const echoEl = createEchoElement(parsed, settings, app);

	// 기존 콘텐츠를 새 UI로 이동
	const echoContent = echoEl.querySelector('.echo-content');
	if (contentEl && echoContent) {
		// contentEl의 children을 echoContent로 이동
		while (contentEl.firstChild) {
			echoContent.appendChild(contentEl.firstChild);
		}
	}

	// 기존 callout을 새 UI로 교체
	calloutEl.empty();
	calloutEl.appendChild(echoEl);
	calloutEl.classList.add('echo-callout-processed');
}

export function createPostProcessor(settings: EchoSettings, app: App) {
	return (el: HTMLElement, ctx: MarkdownPostProcessorContext) => {
		const callouts = el.querySelectorAll('.callout[data-callout="echo"], .callout[data-callout="echo-chat"]');
		callouts.forEach((callout) => {
			processEchoCallout(callout as HTMLElement, settings, app);
		});
	};
}
