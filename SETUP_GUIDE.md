# 把 telegram-model-switcher 插件发布到 GitHub —— 零基础教程

---

## 一、先搞懂几个概念

### Git 是什么？
Git 是一个**版本管理工具**。想象你写文档时会存"初稿"、"修改稿"、"终稿"——Git 自动帮你管理所有版本，还能回退到任意时刻。

### GitHub 是什么？
GitHub 是一个**网站**，让你把 Git 管理的代码存到云端。就像"代码的百度网盘"，别人（或你自己的另一台电脑）可以从上面下载。

### Repository (仓库/repo) 是什么？
一个 repo = 一个项目文件夹。你的插件就是一个 repo。

### Clone 是什么？
Clone = 从 GitHub 把 repo 下载到本地电脑。

### Commit 是什么？
Commit = 存一个版本快照。每次 commit 就是告诉 Git："当前状态我要记录一下"。

### Push 是什么？
Push = 把本地的 commit 上传到 GitHub。

### 总结流程：
```
本地文件 → git add（选择文件）→ git commit（记录版本）→ git push（上传到GitHub）
           ↑                                                    ↓
        你的电脑                                            GitHub 云端
                                                               ↓
                                            另一台电脑 ← git clone（下载下来）
```

---

## 二、前提准备

### 2.1 注册 GitHub 账号
1. 打开 https://github.com
2. 点 "Sign up"，用邮箱注册
3. 验证邮箱

### 2.2 确认本机已安装 Git
```bash
git --version
```
如果显示版本号（如 `git version 2.39.0`），说明已安装。
如果报错，安装：
```bash
# Ubuntu/Debian
sudo apt install git

# macOS
brew install git
```

### 2.3 安装 GitHub CLI（gh 命令行工具）
```bash
# Ubuntu/Debian
sudo apt install gh

# macOS
brew install gh
```

### 2.4 登录 GitHub
```bash
gh auth login
```
按提示操作：
- 选 `GitHub.com`
- 选 `HTTPS`
- 选 `Login with a web browser`
- 它会给你一个代码，在浏览器里粘贴确认

---

## 三、创建 GitHub 仓库并上传代码

### 3.1 进入插件目录
```bash
cd ~/.openclaw/extensions/telegram-model-switcher
```

### 3.2 初始化 Git 仓库
```bash
git init
```
> 这一步告诉 Git："这个文件夹要开始被我管理了"

### 3.3 创建 .gitignore 文件
```bash
cat > .gitignore << 'EOF'
node_modules/
package-lock.json
EOF
```
> `.gitignore` 告诉 Git 哪些文件不要上传。
> `node_modules/` 是依赖包（几百个文件），不需要上传，别人 `npm install` 会自动下载。

### 3.4 添加文件到暂存区
```bash
git add .
```
> `git add .` = 把当前目录所有文件（除了 .gitignore 里排除的）标记为"准备提交"

### 3.5 创建第一个 commit
```bash
git commit -m "Initial commit: telegram-model-switcher plugin for openclaw"
```
> 记录第一个版本快照，`-m` 后面是这次提交的说明

### 3.6 在 GitHub 上创建仓库并推送
```bash
gh repo create telegram-model-switcher --public --source=. --remote=origin --push
```
> 这一条命令做了 4 件事：
> 1. `gh repo create telegram-model-switcher` — 在你的 GitHub 账号下创建名为 `telegram-model-switcher` 的仓库
> 2. `--public` — 设为公开（别的电脑才能访问）
> 3. `--source=.` — 用当前目录作为源
> 4. `--remote=origin --push` — 把本地代码推送上去

### 3.7 验证
```bash
gh repo view --web
```
> 会打开浏览器，你应该能看到你的代码已经在 GitHub 上了

---

## 四、在另一台电脑上安装插件

在新电脑��执行这 3 步：

### 4.1 克隆插件
```bash
git clone https://github.com/你的GitHub用户名/telegram-model-switcher \
  ~/.openclaw/extensions/telegram-model-switcher
```
> 把 `你的GitHub用户名` 换成你真实的用户名

### 4.2 安装依赖
```bash
cd ~/.openclaw/extensions/telegram-model-switcher && npm install
```

### 4.3 注册插件
把下面这段话直接发给那台机器上的 Claude Code（也存在 REGISTER_PROMPT.md 中了）：

> 请帮我在 openclaw 配置文件 ~/.openclaw/openclaw.json 中注册 telegram-model-switcher 插件。需要修改3处：
> 1. 在 plugins.allow 数组中添加 "telegram-model-switcher"
> 2. 在 plugins.entries 中添加 "telegram-model-switcher": { "enabled": true }
> 3. 在 plugins.installs 中添加 "telegram-model-switcher": { "source": "local", "installPath": "实际绝对路径" }

### 4.4 重启 openclaw
```bash
openclaw restart
```

---

## 五、以后更新插件怎么办

### 在开发机（当前电脑）上：
```bash
cd ~/.openclaw/extensions/telegram-model-switcher
# 改了代码之后...
git add .
git commit -m "描述你改了什么"
git push
```

### 在其他电脑上同步：
```bash
cd ~/.openclaw/extensions/telegram-model-switcher
git pull
openclaw restart
```

---

## 六、速查表

| 概念 | 一句话解释 |
|------|-----------|
| Git | 本地版本管理工具 |
| GitHub | 云端代码托管网站 |
| repo | 一个项目 = 一个仓库 |
| clone | 从云端下载项目到本地 |
| commit | 保存一个版本快照 |
| push | 把本地版本上传到云端 |
| pull | 从云端下载最新版本到本地 |
| .gitignore | 告诉 Git 忽略哪些文件 |
| node_modules | npm 依赖包目录，不上传 |
