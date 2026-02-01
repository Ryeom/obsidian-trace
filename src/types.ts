export interface EchoProfile {
	name?: string;
	avatar?: string;
}

export interface EchoSettings {
	profiles: Record<string, EchoProfile>;
	defaultProfile: string;
	dateFormat: 'absolute' | 'relative' | 'both';
}

export interface ParsedEcho {
	type: 'echo' | 'echo-chat';
	profileId: string;
	date: string | null;
	content: string;
	isMe: boolean;
}

export const DEFAULT_SETTINGS: EchoSettings = {
	profiles: {
		'me': {
			name: undefined,
			avatar: undefined
		}
	},
	defaultProfile: 'me',
	dateFormat: 'absolute'
};
