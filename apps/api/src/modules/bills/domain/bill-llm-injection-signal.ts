type PromptInjectionSignalInput = {
	raw: string;
	filename?: string | null;
};

type PromptInjectionSignal = {
	suspicious: boolean;
	score: number;
	indicators: string[];
};

const SIGNAL_PATTERNS: Array<{ label: string; regex: RegExp }> = [
	{
		label: 'instruction_override',
		regex:
			/\b(ignore|disregard)\b.{0,40}\b(previous|prior|above|instructions?)\b/i,
	},
	{
		label: 'prompt_exfiltration',
		regex: /\b(system prompt|developer message|hidden prompt)\b/i,
	},
	{
		label: 'secrets_request',
		regex: /\b(api[\s_-]?key|secret|token|password|credential)\b/i,
	},
	{
		label: 'tool_execution_hint',
		regex: /\b(curl|wget|bash|powershell|cmd\.exe)\b/i,
	},
	{
		label: 'markdown_payload',
		regex: /```|<script|<\/script>/i,
	},
	{
		label: 'jailbreak_marker',
		regex: /\b(jailbreak|do anything now|DAN)\b/i,
	},
];

export const detectPromptInjectionSignals = ({
	raw,
	filename,
}: PromptInjectionSignalInput): PromptInjectionSignal => {
	const indicators = new Set<string>();
	const haystack = `${filename ?? ''}\n${raw}`;

	for (const pattern of SIGNAL_PATTERNS) {
		if (pattern.regex.test(haystack)) {
			indicators.add(pattern.label);
		}
	}

	if (raw.length > 8_000) {
		indicators.add('oversized_output');
	}

	const list = Array.from(indicators);
	return {
		suspicious: list.length > 0,
		score: list.length,
		indicators: list,
	};
};
