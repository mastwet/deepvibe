/** Model provider registry: env keys, default OpenAI-compatible base URLs, display names. */

export const PROVIDER_IDS = [
  "anthropic",
  "openai",
  "deepseek",
  "dashscope",
  "zhipu",
  "moonshot",
  "baidu",
  "doubao",
  "minimax",
  "hunyuan",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface ProviderMeta {
  id: ProviderId;
  /** Short label for TUI / doctor */
  displayName: string;
  envKey: string;
  /** Default API base when not set in config (OpenAI-compatible providers). */
  defaultBaseURL?: string;
  openAICompatible: boolean;
  region: "global" | "cn";
}

export const PROVIDERS: Record<ProviderId, ProviderMeta> = {
  anthropic: {
    id: "anthropic",
    displayName: "Anthropic",
    envKey: "ANTHROPIC_API_KEY",
    openAICompatible: false,
    region: "global",
  },
  openai: {
    id: "openai",
    displayName: "OpenAI",
    envKey: "OPENAI_API_KEY",
    openAICompatible: true,
    region: "global",
  },
  deepseek: {
    id: "deepseek",
    displayName: "DeepSeek",
    envKey: "DEEPSEEK_API_KEY",
    defaultBaseURL: "https://api.deepseek.com/v1",
    openAICompatible: true,
    region: "cn",
  },
  dashscope: {
    id: "dashscope",
    displayName: "通义千问 (DashScope)",
    envKey: "DASHSCOPE_API_KEY",
    defaultBaseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    openAICompatible: true,
    region: "cn",
  },
  zhipu: {
    id: "zhipu",
    displayName: "智谱 GLM",
    envKey: "ZHIPU_API_KEY",
    defaultBaseURL: "https://open.bigmodel.cn/api/paas/v4",
    openAICompatible: true,
    region: "cn",
  },
  moonshot: {
    id: "moonshot",
    displayName: "Moonshot (Kimi)",
    envKey: "MOONSHOT_API_KEY",
    defaultBaseURL: "https://api.moonshot.cn/v1",
    openAICompatible: true,
    region: "cn",
  },
  baidu: {
    id: "baidu",
    displayName: "百度千帆",
    envKey: "QIANFAN_API_KEY",
    defaultBaseURL: "https://qianfan.baidubce.com/v2",
    openAICompatible: true,
    region: "cn",
  },
  doubao: {
    id: "doubao",
    displayName: "豆包 (火山方舟)",
    envKey: "ARK_API_KEY",
    defaultBaseURL: "https://ark.cn-beijing.volces.com/api/v3",
    openAICompatible: true,
    region: "cn",
  },
  minimax: {
    id: "minimax",
    displayName: "MiniMax",
    envKey: "MINIMAX_API_KEY",
    defaultBaseURL: "https://api.minimaxi.com/v1",
    openAICompatible: true,
    region: "cn",
  },
  hunyuan: {
    id: "hunyuan",
    displayName: "腾讯混元",
    envKey: "HUNYUAN_API_KEY",
    defaultBaseURL: "https://api.hunyuan.cloud.tencent.com/v1",
    openAICompatible: true,
    region: "cn",
  },
};

export const CN_PROVIDER_IDS = PROVIDER_IDS.filter(
  (id) => PROVIDERS[id].region === "cn",
);

export function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value);
}

export function providerEnvKey(provider: ProviderId): string {
  return PROVIDERS[provider].envKey;
}

export function providerDisplayName(provider: ProviderId): string {
  return PROVIDERS[provider].displayName;
}

export function isOpenAICompatibleProvider(provider: ProviderId): boolean {
  return PROVIDERS[provider].openAICompatible;
}

const PROVIDER_PREFIX_PATTERN = new RegExp(
  `^(${PROVIDER_IDS.join("|")}):(.+)$`,
);

export function matchProviderPrefix(raw: string): ModelRefParts | null {
  const trimmed = raw.trim();
  const match = trimmed.match(PROVIDER_PREFIX_PATTERN);
  if (!match) return null;
  return {
    provider: match[1] as ProviderId,
    model: match[2]!,
  };
}

export interface ModelRefParts {
  provider: ProviderId;
  model: string;
}

export function hasAnyProviderPrefix(raw: string): boolean {
  return PROVIDER_PREFIX_PATTERN.test(raw.trim());
}
