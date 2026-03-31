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
    // agents.defaults.models has entries like "cedricapi/gpt-5.4": { alias: "GPT 5.4" }
    const aliasMap = new Map<string, { provider: string; model: string; alias: string }>();
    const modelsConfig = (cfg as any)?.agents?.defaults?.models;
    if (modelsConfig && typeof modelsConfig === "object") {
      for (const [fullKey, value] of Object.entries(modelsConfig)) {
        const alias = (value as any)?.alias;
        if (typeof alias === "string" && alias.trim()) {
          const slashIdx = fullKey.indexOf("/");
          if (slashIdx > 0) {
            const provider = fullKey.slice(0, slashIdx);
            const model = fullKey.slice(slashIdx + 1); // keeps nested slashes like "openai/gpt-5.4-pro"
            aliasMap.set(alias.toLowerCase(), { provider, model, alias });
          }
        }
      }
    }

    api.logger.info?.(
      `[model-switcher] Loaded ${aliasMap.size} aliases: ${[...aliasMap.keys()].join(", ")}`
    );

    // Register inbound_claim hook with high priority
    api.on(
      "inbound_claim",
      async (event, ctx) => {
        // Only handle telegram messages
        if (event.channel !== "telegram") return;

        const text = (event.body ?? event.content ?? "").trim();

        // Match "切<alias>" pattern (Chinese character 切 + model alias)
        const match = text.match(/^切\s*(.+)$/);
        if (!match) return;

        const requested = match[1].trim().toLowerCase();
        const target = aliasMap.get(requested);

        if (!target) {
          // Unknown alias — send help message listing available aliases
          const available = [...aliasMap.entries()]
            .map(([alias, t]) => `  ${alias} → ${t.provider}/${t.model}`)
            .join("\n");

          try {
            const chatId = ctx.conversationId ?? event.conversationId;
            if (chatId) {
              await runtime.channel.telegram.sendMessageTelegram(
                chatId,
                `未知模型别名「${match[1].trim()}」\n\n可用模型:\n${available}`,
                {}
              );
            }
          } catch (err) {
            api.logger.error?.(`[model-switcher] Failed to send unknown-alias reply: ${err}`);
          }
          return { handled: true };
        }

        // Switch model by updating session store
        try {
          const agentId = undefined; // use default agent
          const storePath = runtime.channel.session.resolveStorePath(
            (cfg as any)?.agents?.defaults?.workspace,
            { agentId }
          );

          // Derive session key from context (same pattern as telegram channel)
          const sessionConversationId = ctx.conversationId;
          if (!sessionConversationId) {
            api.logger.error?.("[model-switcher] No conversationId in context");
            return { handled: true };
          }

          // Build session key: telegram channels use "telegram:<conversationId>"
          const sessionKey = `telegram:${sessionConversationId}`;

          // Use loadSessionStore + saveSessionStore for the update
          const { loadSessionStore, saveSessionStore } = runtime.agent.session;
          const store = loadSessionStore(storePath, { skipCache: true });
          const entry = store[sessionKey] ?? {};
          store[sessionKey] = entry;

          // Apply model override
          entry.providerOverride = target.provider;
          entry.modelOverride = target.model;
          // Clear runtime model fields so next request picks up the override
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

          // Notify user
          const chatId = ctx.conversationId;
          if (chatId) {
            await runtime.channel.telegram.sendMessageTelegram(
              chatId,
              `✅ 已切换到 ${target.alias} (${target.provider}/${target.model})`,
              {}
            );
          }
        } catch (err) {
          api.logger.error?.(`[model-switcher] Failed to switch model: ${err}`);
          const chatId = ctx.conversationId;
          if (chatId) {
            try {
              await runtime.channel.telegram.sendMessageTelegram(
                chatId,
                `❌ 切换模型失败: ${err}`,
                {}
              );
            } catch {}
          }
        }

        return { handled: true };
      },
      { priority: 200 }
    );
  },
};
