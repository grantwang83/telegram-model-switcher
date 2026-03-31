请帮我在 openclaw 配置文件 ~/.openclaw/openclaw.json 中注册 telegram-model-switcher 插件。

要求是"幂等修改"：如果字段已存在就更新，不要重复添加；保留其他已有配置不变。

需要检查并修改以下内容：

1. `plugins.allow` 数组中确保同时包含：
   - `"telegram"`
   - `"telegram-model-switcher"`

2. `plugins.entries` 中确保存在：
   ```json
   "telegram-model-switcher": {
     "enabled": true
   }
   ```

3. `plugins.installs` 中确保存在：
   ```json
   "telegram-model-switcher": {
     "source": "path",
     "installPath": "$HOME/.openclaw/extensions/telegram-model-switcher"
   }
   ```
   注意：installPath 必须写成实际绝对路径（用当前用户的 $HOME 展开），不要保留 `~`。

修改完成后，请执行并确认：
- `openclaw config validate` 输出 config valid
- `openclaw plugins doctor` 无报错（info 级别可以忽略）
