# 🍎 食物银行 · 临期捐赠预警系统

食物银行全栈小应用，用于管理捐赠食品的入库、库存及领取流程，通过三级预警机制及时发现临期和过期食品。

## 功能特性

- **入库登记**：录入品名、数量、保质期截止日期、存放货架号，自动计算预警级别
- **库存列表**：展示所有库存，支持按预警级别筛选、按剩余天数/保质期/入库时间排序
- **领取登记**：志愿者领取扣减数量，同一品可分批领取，不能超过剩余数量，归零自动归档
- **仪表盘**：四级预警统计卡片（正常/临期/紧急/过期），今日优先发放清单
- **预警机制**：
  - 🟢 正常：剩余保质期 > 7 天
  - 🟡 临期预警：剩余保质期 4~7 天
  - 🟠 紧急：剩余保质期 1~3 天
  - 🔴 已过期：剩余保质期 ≤ 0 天
- **定时刷新**：后端服务启动时自动刷新预警级别，每日 00:05 定时刷新

## 技术栈

| 层级 | 技术 |
|-----|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS + React Router + Zustand + Lucide Icons |
| 后端 | Node.js + Express + TypeScript + Prisma ORM + Zod + node-cron |
| 数据库 | PostgreSQL 15 |
| 部署 | Docker Compose（Nginx 托管前端） |

## 项目结构

```
.
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── controllers/     # Express 控制器
│   │   ├── services/        # 业务逻辑（预警计算/库存/领取）
│   │   ├── routes/          # 路由定义
│   │   └── index.ts         # 应用入口
│   ├── prisma/
│   │   ├── schema.prisma    # Prisma 数据模型
│   │   ├── seed.ts          # 示例数据种子
│   │   └── migrations/      # 数据库迁移
│   ├── Dockerfile
│   └── package.json
├── frontend/                # 前端应用
│   ├── src/
│   │   ├── components/      # 公共组件
│   │   ├── pages/           # 页面（仪表盘/库存/入库/领取）
│   │   ├── utils/           # API 封装、工具函数
│   │   ├── types/           # TypeScript 类型
│   │   └── store/           # Zustand 状态管理
│   ├── nginx.conf           # Nginx 配置（含 /api 反向代理）
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## 快速开始（Docker Compose 部署）

### 前置要求

- Docker Engine 20.10+
- Docker Compose v2

### 1. 启动服务

在项目根目录执行：

```bash
docker compose up -d --build
```

首次启动会依次执行：
1. 构建前端镜像（Vite 打包 → Nginx）
2. 构建后端镜像（TypeScript 编译）
3. 启动 PostgreSQL（等待健康检查通过）
4. 启动后端服务（自动执行数据库迁移 + 刷新预警级别）
5. 启动前端 Nginx

等待约 30~60 秒，可通过以下命令查看日志确认就绪：

```bash
docker compose logs -f backend
```

当日志中出现以下内容时表示启动成功：
```
[DB] Database connection established
[AlertService] Running initial alert refresh...
[Server] Food Bank API running on port 3000
```

### 2. 访问端口

| 服务 | 地址 | 说明 |
|-----|------|------|
| 前端 Web | http://localhost:8080 | 用户界面入口 |
| 后端 API | http://localhost:3000 | 直接访问 API，前缀 `/api` |
| PostgreSQL | localhost:5432 | 数据库（账号：postgres / postgres，数据库：foodbank） |

### 3. 初始化示例数据（可选）

如果需要预置演示数据，可执行以下命令导入种子数据：

```bash
docker compose exec backend npx tsx prisma/seed.ts
```

导入后会预置 7 条覆盖四种预警级别的食品记录。

### 4. 停止服务

```bash
docker compose down
```

如需同时清除数据库数据：

```bash
docker compose down -v
```

---

## 本地开发模式（不使用 Docker）

如需本地调试，可分别启动前后端：

### 后端

```bash
cd backend
npm install
# 先启动本地 PostgreSQL 或修改 .env 中 DATABASE_URL
npx prisma migrate deploy
npm run dev    # 监听 3000 端口
```

### 前端

```bash
cd frontend
npm install
npm run dev    # 监听 5173 端口，已内置 /api → http://localhost:3000 代理
```

---

## 示例操作路径：从入库 → 临期变红 → 领取清库

下面演示一条完整的生命周期：**「临期的草莓牛奶」从入库登记 → 变为过期红色预警 → 志愿者全部领完自动归档**。

### 第 1 步：入库登记（录入临期食品）

1. 打开 http://localhost:8080 ，点击顶部导航「入库登记」。
2. 填写表单：
   - **品名**：`草莓牛奶 250ml`
   - **数量**：`10`
   - **保质期截止日期**：选择 **今天 + 5 天**（例如今天是 18 号，则选 23 号，触发黄色临期预警）
   - **货架号**：`B-05`
3. 填写日期后可以看到「预计预警：临期预警 · 剩余 5 天」。
4. 点击「确认入库」。
5. 页面显示「入库成功」，可点击「查看库存列表」验证。

### 第 2 步：查看库存预警状态

1. 进入「库存列表」页面。
2. 在列表中找到「草莓牛奶 250ml」，预警状态显示为 **🟡 临期预警**，剩余 5 天。
3. 也可以点击顶部「仪表盘」，可见「临期预警 (7天内)」卡片数字 +1。

### 第 3 步：手动刷新模拟「临期变红」

真实场景下系统会在每日 00:05 自动刷新预警。为了演示，我们手动触发：

1. 进入「仪表盘」，点击右上角「刷新预警」按钮。
2. 由于我们入库时选的是 +5 天，当前仍为黄色。要演示过期，我们可以通过 API 方式将该食品的保质期改为昨天：
   - 或者更简单：**在入库时就把保质期选成「昨天或今天」**，系统会直接标红 🔴。
   - 重新入库一条测试数据：品名 `临期测试蛋糕`，数量 3，保质期选**昨天**，货架 `D-01`。
3. 刷新仪表盘，可以看到「已过期」卡片数字 +1，「今日优先发放清单」中出现该条红色记录。

### 第 4 步：志愿者领取（分两批领完）

1. 点击「领取登记」。
2. **第一批领取**：
   - 选择食品：`临期测试蛋糕（剩余 3）· 货架 D-01`
   - 领取数量：点击 `+` 调整为 `2`（或直接输入）
   - 志愿者姓名：`李四`
   - 点击「确认领取」→ 提示「领取成功，剩余 1」
3. **第二批领取（清库）**：
   - 再次选择食品：`临期测试蛋糕（剩余 1）`
   - 点击「全部领取」快捷按钮，数量自动变为 `1`
   - 志愿者姓名：`王五`
   - 点击「确认领取」→ 提示「临期测试蛋糕 已全部领取完毕并自动归档」

### 第 5 步：验证归档

1. 回到「库存列表」，「临期测试蛋糕」已不再显示（数量归零自动归档，默认不展示归档项）。
2. 回到「仪表盘」，「已过期」卡片数字减 1。
3. 右侧「最近领取记录」列表中可以看到李四（-2）和王五（-1）两条领取流水。

---

## API 速查

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/health` | 健康检查 |
| GET | `/api/dashboard` | 仪表盘统计 + 优先发放清单 |
| GET | `/api/inventory?alertLevel=&sortBy=&sortOrder=` | 库存列表，支持筛选排序 |
| GET | `/api/inventory/:id` | 单个库存详情 |
| POST | `/api/inventory` | 新增入库 `{name, quantity, expiryDate, shelfNumber}` |
| POST | `/api/inventory/:id/pickup` | 领取扣减 `{quantity, volunteerName}` |
| GET | `/api/pickup-records` | 最近领取记录（50条） |
| POST | `/api/refresh-alerts` | 手动触发刷新所有预警级别 |

---

## 设计说明

- **预警级别保证一致性**：后端在三个时机同步更新预警字段——入库时实时计算、服务启动时全量扫描、每日 00:05 通过 node-cron 定时刷新。前端列表和仪表盘显示完全依赖后端数据，不会出现前端显示与列表不一致的问题。
- **领取扣减原子性**：使用 Prisma 事务（`$transaction`）保证扣减库存与写入领取记录同时成功或失败。
- **自动归档**：当 `quantity` 被扣减为 0 时，自动设置 `isArchived = true`，库存列表默认过滤归档项。
- **前端代理**：Nginx 将 `/api/*` 反向代理到后端容器，避免 CORS 问题，生产环境仅需暴露 8080 端口即可。
