import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";

export default {
  id: "telegram-model-switcher",
  name: "Telegram Model Switcher",
  description: "Intercept '切<alias>' in Telegram to switch models without LLM",

  register(api: OpenClawPluginApi) {
    const runtime = api.runtime;
    if (!runtime) return;

    const cfg = api.config;

    // Build alias → { provider, model } map from config
    const aliasMap = new Map<string, { provider: string; model: string; alias: string }>();
    const modelsConfig = (cfg as any)?.agents?.defaults?.models;
    if (modelsConfig && typeof modelsConfig === "object") {
      for (const [fullKey, value] of Object.entries(modelsConfig)) {
        const alias = (value as any)?.alias;
        if (typeof alias === "string" && alias.trim()) {
          const slashIdx = fullKey.indexOf("/");
          if (slashIdx > 0) {
            const provider = fullKey.slice(0, slashIdx);
            const model = fullKey.slice(slashIdx + 1);
            aliasMap.set(alias.toLowerCase(), { provider, model, alias });
          }
        }
      }
    }

    api.logger.info?.(
      `[model-switcher] Loaded ${aliasMap.size} aliases: ${[...aliasMap.keys()].join(", ")}`
    );

    if (typeof api.on !== "function") {
      api.logger.warn?.("[model-switcher] api.on not available. Hook not registered.");
      return;
    }

    // Use before_dispatch — this hook is actually called in the telegram message flow
    // (inbound_claim only fires for plugin-owned conversation bindings)
    api.on(
      "before_dispatch",
      async (event, ctx) => {
        const text = (event.body ?? event.content ?? "").trim();

        // Match "切<alias>" pattern
        const match = text.match(/^切\s*(.+)$/);
        if (!match) return;

        const requested = match[1].trim().toLowerCase();
        const target = aliasMap.get(requested);

        if (!target) {
          const available = [...aliasMap.entries()]
            .map(([alias, t]) => `  ${alias} → ${t.provider}/${t.model}`)
            .join("\n");
          return {
            handled: true,
            text: `未知模型别名「${match[1].trim()}」\n\n可用模型:\n${available}`,
          };
        }

        // Switch model by updating session store
        try {
          const sessionKey = (ctx as any).sessionKey ?? (event as any).sessionKey;
          if (!sessionKey) {
            api.logger.error?.("[model-switcher] No sessionKey in context");
            return { handled: true, text: "切换失败: 无法获取 sessionKey" };
          }

          const storePath = runtime.channel.session.resolveStorePath(
            undefined,
            { agentId: "main" }
          );

          const { loadSessionStore, saveSessionStore } = runtime.agent.session;
          const store = loadSessionStore(storePath, { skipCache: true });
          const entry = store[sessionKey] ?? {};
          store[sessionKey] = entry;

          entry.providerOverride = target.provider;
          entry.modelOverride = target.model;
          delete (entry as any).model;
          delete (entry as any).modelProvider;
          delete (entry as any).contextTokens;
          delete (entry as any).fallbackNoticeSelectedModel;
          delete (entry as any).fallbackNoticeActiveModel;
          delete (entry as any).fallbackNoticeReason;
          entry.updatedAt = Date.now();

          await saveSessionStore(storePath, store);

          api.logger.info?.(
            `[model-switcher] Switched to ${target.provider}/${target.model} (alias: ${target.alias}) for session ${sessionKey}`
          );

          return {
            handled: true,
            text: `已切换到 ${target.alias} (${target.provider}/${target.model})`,
          };
        } catch (err) {
          api.logger.error?.(`[model-switcher] Failed to switch model: ${err}`);
          return { handled: true, text: `切换模型失败: ${err}` };
        }
      },
      { priority: 200 }
    );
  },
};
