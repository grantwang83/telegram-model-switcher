请帮我在 openclaw 配置文件 ~/.openclaw/openclaw.json 中注册 telegram-model-switcher 插件。需要修改3处：

1. 在 `plugins.allow` 数组中添加 `"telegram-model-switcher"`
2. 在 `plugins.entries` 中添加：
   ```json
   "telegram-model-switcher": {
     "enabled": true
   }
   ```
3. 在 `plugins.installs` 中添加：
   ```json
   "telegram-model-switcher": {
     "source": "local",
     "installPath": "~/.openclaw/extensions/telegram-model-switcher"
   }
   ```
   注意 installPath 要展开为实际的绝对路径（用 $HOME 的值替换 ~）。

修改完成后，验证 JSON 格式正确。
