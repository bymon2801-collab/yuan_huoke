# 元跨境自动获客增长系统

本项目也叫 `yuan_huoke`，用于跨境电商服务商做获客内容、知识库、内容日历、数据复盘和线索管理。

这是第一版本地系统，使用 Next.js App Router + SQLite + Tailwind CSS。

## 已完成模块

- 首页数据看板
- 知识库新增、编辑、删除
- 思维导图和资料文件一键导入知识库
- 模拟内容生成，并自动加入内容日历
- 适配亚马逊评价业务的内容生成技能
- 敏感词检测与替换提示
- 内容日历、平台筛选、一键复制文案、多选删除
- 发布后数据录入
- 爆点分析与自我优化建议
- 线索新增、编辑、删除和筛选
- 每日复盘报告

## Windows 本地运行步骤

1. 安装 Node.js

   打开 https://nodejs.org/ ，下载 LTS 版本并安装。安装完成后重新打开 PowerShell。

2. 进入项目目录

   ```powershell
   cd C:\Users\1111\Desktop\yuan_huoke
   ```

3. 安装依赖

   ```powershell
   npm install
   ```

4. 构建系统

   ```powershell
   npm run build
   ```

5. 启动本地系统

   ```powershell
   npm run start
   ```

6. 打开浏览器访问

   ```text
   http://localhost:3000
   ```

## 使用顺序

1. 先进入“导图导入”，上传 `.xmind`、`.mm`、`.md`、`.txt` 或 `.json` 资料。
2. 进入“知识库”，检查和编辑自动归档后的业务资料、接单规则、价格说明、客户话术和风控词库。
3. 进入“内容生成”，选择平台、主题、生成技能和数量。
4. 进入“内容日历”，复制文案并手动发布到对应平台。
5. 发布后进入“数据录入”，填写阅读、点赞、私信、加微信、成交等数据。
6. 进入“爆点分析”和“每日复盘”，查看下一轮优化建议。
7. 进入“线索管理”，记录客户来源、需求、跟进人和成交情况。

## 数据位置

SQLite 数据库会自动创建在：

```text
C:\Users\1111\Desktop\yuan_huoke\data\yuan-growth.db
```

## 后续预留

`lib/openai-placeholder.ts` 已预留 OpenAI API 接口位置。当前第一版只使用模拟生成，不会调用任何外部 AI 接口。
