# 贡献指引

如果发现功能问题，可从 [Issues](https://github.com/unknowlei/nanobanana-website/issues) 提供复现步骤、浏览器和期望结果。安全问题请按 [SECURITY.md](SECURITY.md) 私下联系维护者。

1. Fork 后从默认分支创建功能分支，把更改限制在一个问题。
2. 安装依赖并运行 `npm run build`、`node --test tests/*.test.mjs`。涉及界面的改动，另外验证 `npm run dev` 的浏览、搜索或复制入口。
3. 涉及投稿、审核或同步时，在自己的 Firebase、Vercel、存储和 GitHub 仓库测试；不使用演示服务的真实账号、数据或凭证。
4. 在 PR 写明动机、变更及验证结果。不要提交 API 密钥、服务账号、实际用户数据或本地配置文件。
5. 加入配图、提示词或其他素材前确认有权授权所需的用途，并记录作者、来源和适用许可。无法确认的内容不要提交。
