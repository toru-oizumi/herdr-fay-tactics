import type { ExecResult } from "herdr";
import type { ConversationInput, ProviderReply, Turn } from "./companion.js";

interface ProviderEntry {
  provider?: string;
  codexHome?: string;
  claudeConfigDir?: string;
  model?: string;
  credentialStore?: Route["credentialStore"];
  legacyRoute?: string;
}
interface CodexEvent {
  type?: string;
  item?: { type?: string; text?: string };
  error?: { message?: string };
  message?: string;
}
export interface Route {
  provider: "codex" | "claude-code";
  configDir: string;
  model?: string;
  credentialStore?: "file" | "keyring" | "auto";
  legacyRoute?: string;
}

import {
  claudeArgs,
  claudeInvocation,
  conversationPrompt,
  describeAuth,
  conversationInstructions,
  parseClaude,
} from "./companion.js";

export const providerSettingsFile = "fay-tactics-providers.json";
const profilePattern = /^\.[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;
const credentialStores = new Set(["file", "keyring", "auto"]);
const modelPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/;

export function readProvider(raw: string, scope: string): Route {
  if (typeof raw !== "string")
    throw new Error("接続設定ファイルが見つかりません。");
  let settings: { groups?: Record<string, ProviderEntry> };
  try {
    settings = JSON.parse(raw);
  } catch {
    throw new Error("接続設定ファイルのJSONを確認してください。");
  }
  const groups = settings?.groups;
  const entry = groups && Object.hasOwn(groups, scope) ? groups[scope] : null;
  if (entry?.provider !== "codex" && entry?.provider !== "claude-code") {
    throw new Error(
      `${scope}の会話プロバイダーを接続設定ファイルで指定してください。`,
    );
  }
  const configDir =
    entry.provider === "codex" ? entry.codexHome : entry.claudeConfigDir;
  if (typeof configDir !== "string" || !profilePattern.test(configDir)) {
    throw new Error(
      `${scope}の認証ディレクトリを接続設定ファイルで確認してください。`,
    );
  }
  if (
    entry.model !== undefined &&
    (typeof entry.model !== "string" || !modelPattern.test(entry.model))
  ) {
    throw new Error(`${scope}のモデル名を接続設定ファイルで確認してください。`);
  }
  const credentialStore = entry.credentialStore;
  if (
    credentialStore !== undefined &&
    (entry.provider !== "codex" || !credentialStores.has(credentialStore))
  ) {
    throw new Error(
      `${scope}のCodex認証の保存方式を接続設定ファイルで確認してください。`,
    );
  }
  return {
    provider: entry.provider,
    configDir,
    model: entry.model,
    credentialStore,
    legacyRoute: entry.legacyRoute,
  };
}

export function providerName(route: Route) {
  return route.provider === "codex" ? "Codex" : "Claude Code";
}

export function routeKey(route: Route) {
  const storage = route.credentialStore ? `:${route.credentialStore}` : "";
  return `${route.provider}:${route.configDir}${storage}`;
}

export function providerHistory(history: Turn[], route: Route) {
  const oldRoute = route.legacyRoute ?? "claude-code:.claude";
  const key = routeKey(route);
  return history.filter((turn) => (turn.route ?? oldRoute) === key);
}

export function providerInvocation(
  home: string,
  route: Route,
  input?: ConversationInput,
  persona?: string | null,
) {
  if (route.provider === "claude-code") {
    const args = input
      ? claudeArgs(input, route.model, persona)
      : ["--safe-mode", "auth", "status", "--json"];
    return claudeInvocation(home, route.configDir, args);
  }

  const environment = [
    "-u",
    "OPENAI_API_KEY",
    "-u",
    "CODEX_API_KEY",
    "-u",
    "OPENAI_BASE_URL",
    "-u",
    "CODEX_ACCESS_TOKEN",
    `CODEX_HOME=${home}/${route.configDir}`,
  ];
  const args = input
    ? [
        "--ask-for-approval",
        "never",
        "exec",
        "--ignore-user-config",
        "--ephemeral",
        "--skip-git-repo-check",
        "--sandbox",
        "read-only",
        "--disable",
        "shell_tool",
        "--disable",
        "unified_exec",
        "--disable",
        "apps",
        "--disable",
        "plugins",
        "--disable",
        "hooks",
        "--disable",
        "memories",
        "-c",
        'web_search="disabled"',
        "--json",
        ...(route.model ? ["--model", route.model] : []),
        "--",
        `${conversationInstructions(persona)}\n\n${JSON.stringify(conversationPrompt(input))}`,
      ]
    : ["login", "status"];
  const credentialArgs = route.credentialStore
    ? ["-c", `cli_auth_credentials_store="${route.credentialStore}"`]
    : [];
  return {
    command: "/usr/bin/env",
    args: [
      ...environment,
      `${home}/.local/bin/codex`,
      ...credentialArgs,
      ...args,
    ],
  };
}

export function codexChatGPTAuthenticated(result: ExecResult) {
  const status = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  return result.code === 0 && /^Logged in using ChatGPT[ \t]*$/im.test(status);
}

export function reconnectCommand(route: Route, createDirectory = false) {
  const directory = `"$HOME/${route.configDir}"`;
  if (route.provider === "claude-code") {
    return `CLAUDE_CONFIG_DIR=${directory} "$HOME/.local/bin/claude" auth login`;
  }
  const storage = route.credentialStore
    ? ` -c 'cli_auth_credentials_store="${route.credentialStore}"'`
    : "";
  const login = `CODEX_HOME=${directory} "$HOME/.local/bin/codex"${storage} login`;
  return createDirectory ? `install -d -m 700 ${directory} && ${login}` : login;
}

export function providerAuth(route: Route, result: ExecResult) {
  if (route.provider === "claude-code") {
    const { message, authRequired } = describeAuth(result);
    return { message, command: authRequired ? reconnectCommand(route) : null };
  }
  if (codexChatGPTAuthenticated(result)) {
    return {
      message: "HerdrからCodexのChatGPT認証を確認しました。",
      command: null,
    };
  }
  const status = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (/CODEX_HOME points to .+path does not exist/i.test(status)) {
    return {
      message: "Codexプロファイルが未作成です。",
      command: reconnectCommand(route, true),
    };
  }
  if (
    /not logged in|no (?:valid )?(?:auth|credentials)|logged in using (?:an? )?api key/i.test(
      status,
    )
  ) {
    return {
      message: "CodexのChatGPT認証がありません。",
      command: reconnectCommand(route),
    };
  }
  return {
    message: `Codexの認証状態を読み取れませんでした（終了コード ${result.code}）。`,
    command: null,
  };
}

export function providerReply(route: Route, result: ExecResult): ProviderReply {
  if (route.provider === "claude-code") return parseClaude(result);
  let reply = null;
  let failure = "";
  for (const line of (result.stdout ?? "").split(/\r?\n/)) {
    let event: CodexEvent;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (
      event?.type === "item.completed" &&
      event.item?.type === "agent_message" &&
      typeof event.item.text === "string"
    ) {
      reply = event.item.text.trim();
    }
    if (event?.type === "turn.failed" || event?.type === "error")
      failure = event.error?.message ?? event.message ?? failure;
  }
  if (result.code === 0 && reply)
    return { reply: [...reply].slice(0, 1600).join(""), error: null };
  const details = `${failure}\n${result.stderr ?? ""}`;
  if (
    /not logged in|unauthenticated|unauthorized|authentication failed|token has expired|\b401\b/i.test(
      details,
    )
  ) {
    return {
      reply: null,
      error: "CodexのChatGPT認証が必要です。",
      authRequired: true,
    };
  }
  if (
    /enotfound|could not resolve|network|econnreset|connect(?:ion)? refused/i.test(
      details,
    )
  ) {
    return {
      reply: null,
      error:
        "Codexが通信できませんでした。Macの接続を確認して再送してください。",
    };
  }
  if (result.code === 124 || /timed? out|timeout/i.test(details)) {
    return {
      reply: null,
      error: "Codexの応答が時間内に届きませんでした。再送できます。",
    };
  }
  if (/rate[ -]limit|usage limit|overloaded|\b429\b/i.test(details)) {
    return {
      reply: null,
      error:
        "Codexの利用上限、または一時的な混雑です。時間を置いて再送してください。",
    };
  }
  return {
    reply: null,
    error: `Codexから本文が返りませんでした（終了コード ${result.code}）。「接続診断」で認証状態を確認できます。`,
  };
}
