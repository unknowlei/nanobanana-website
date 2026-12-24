# Nano Banana 提示词收纳盒

浏览、搜索和整理图像提示词及配图的网页。项目提供分类筛选、提示词复制、用户投稿与管理员审核，不是 Nano Banana 模型的官方站点，也不在本仓库内运行生图模型。

- 在线预览：[bmzxdlj.cn](https://bmzxdlj.cn/)
- 前端：React 18、Vite、Tailwind CSS；投稿与审核使用 Firebase，服务端接口位于 `api/`，可部署在 Vercel。

## 本机开发

建议使用 Node.js 22 LTS 与 npm。在命令行执行：

```bash
git clone https://github.com/unknowlei/nanobanana-website.git
cd nanobanana-website
npm ci
npm run dev
```

打开 Vite 打印的本机地址（默认 `http://localhost:5173`）。仅查看界面与提示词不需要 GitHub 写入令牌；默认前端读取仓库的公开提示词数据，失败时回退到 `public/data.json`。离线预览可将 `src/utils/promptData.js` 中的远程数据源换成自己可访问的公开数据源，或改用本地数据。

```bash
npm run build   # 产物写到 dist/
npm run preview # 本机预览构建
node --test tests/*.test.mjs
```

## 自建投稿与审核服务

Vite 开发服务不会运行 `/api/*`；开发相关功能时使用已配置的 `vercel dev`，或独立的 Vercel 预览项目。请使用自己的 Firebase 项目、测试账号、上传存储与 GitHub 仓库，不要向演示站或其后端写入测试内容。配置项不仅包括环境变量：部署前检查 `src/firebase.js`、`lib/admin-auth.js` 及 `api/` 中绑定的 Firebase 项目、管理员与存储设置，改成你自己的配置，并部署仓库的 `firestore.rules`。

从 [`.env.example`](.env.example) 复制一份为本机 `.env.local`，生产只通过托管平台的私有环境变量配置。不要提交持有真实值的文件，也不要给服务端凭证加 `VITE_` 前缀。

| 变量 | 用途 |
| --- | --- |
| `GITHUB_TOKEN` | 服务端 GitHub 同步和 GitHub 图片上传所用的写入令牌；只授予目标仓库所需的权限。 |
| `GITHUB_REPO` | 你自己的目标仓库，格式 `owner/repository`。 |
| `GITHUB_FILE_PATH` | 同步目的文件，默认 `public/data.json`。 |
| `GITHUB_UPLOAD_BRANCH` | GitHub 图片上传分支，默认 `uploads`。 |
| `FREEIMAGE_API_KEY` | 可选：使用你自己的 Freeimage 上传凭证。 |

详见 [认证与同步](AUTH_SETUP.md)、[Firestore 配置](FIREBASE_SETUP.md)与[投稿说明](README_FIREBASE.md)。运行公共实例前，应复核上传、代理和管理接口的访问边界，不要将开发环境或示例数据当作生产配置。

## 贡献和许可

欢迎提交修复、翻译、可访问性与使用文档改进。见 [贡献指引](CONTRIBUTING.md) 与 [安全报告](SECURITY.md)。

仓库中维护者有权授权的原创软件代码采用 [MIT 许可](LICENSE)。收录的提示词、配图、投稿、品牌标识和第三方依赖不因收录而取得 MIT 授权；再分发前请核对其各自的权利和许可。详见 [第三方内容说明](THIRD_PARTY_NOTICES.md)。
