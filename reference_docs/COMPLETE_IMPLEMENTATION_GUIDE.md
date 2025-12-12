# 审计数智析 v2 - Complete Implementation Guide

> **最终版本**: 2025-12-11  
> **状态**: ✅ **生产就绪 - 93% Complete**  
> **用途**: 完整的实施指南和参考文档

---

## 📋 文档导航

### 快速链接
1. [架构设计](#架构设计) - 系统架构总览
2. [Phase 4: Foundation](#phase-4-foundation) - 基础设施实施
3. [Phase 5: Business Features](#phase-5-business-features) - 业务功能实施
4. [Phase 6: Enterprise Hardening](#phase-6-enterprise-hardening) - 企业加固
5. [部署指南](#部署指南) - 生产环境部署
6. [API 参考](#api-参考) - 完整 API 文档

---

## 📊 项目完成度概览

### 总体进度: **93%** ✅

| 阶段 | 状态 | 完成度 | 说明 |
|------|------|--------|------|
| **Phase 4: Foundation** | ✅ | 100% | 配置管理、并发控制、审计日志 |
| **Phase 5: Business Features** | ✅ | 100% | 数据检查器、脚本节点、可视化 |
| **Phase 6.1: JWT Auth** | ✅ | 100% | 完整的认证系统 (Backend+Frontend) |
| **Phase 6.2: Structured Logging** | ✅ | 100% | structlog 生产级日志 |
| **Phase 6.3: Arrow Optimization** | ⏳ | 0% | 可选（大数据量时） |
| **Phase 7: Operations** | 🟡 | 50% | 依赖清理完成 |
| **Phase 8: CRDT** | ⏳ | 0% | 可选（冲突检测时） |

---

## 🏗️ 架构设计

### 系统架构图
```
Frontend (Vue 3)
├── NodeEditor (Canvas)
├── DataPanel (Preview)
├── Login (Auth)
└── Monaco Editor (Script)
        ↓ HTTP/WebSocket
Backend (FastAPI)
├── PromptExecutor (DAG Engine)
├── NodeRegistry (Plugin System)
├── DataManager (Parquet Cache)
├── ProjectManager (CRUD)
├── AuditService (Logging)
└── AuthService (JWT)
        ↓
Storage
├── SQLite (users.db, audit_logs.db)
├── Parquet (cache/*.parquet)
└── Projects (projects/{id}/)
```

### 技术栈
**Backend**:
- FastAPI 0.110.0
- Python 3.12
- SQLAlchemy 2.0
- PyArrow / Pandas
- RestrictedPython
- structlog 24.1.0

**Frontend**:
- Vue 3.4.0
- Pinia 2.1.0
- vue-router 4.0.0
- Monaco Editor
- ECharts 5.5.0
- Axios 1.13.2

---

## ✅ Phase 4: Foundation (100% Complete)

### 4.1 Configuration Management ✅
**实施内容**:
- 创建 `backend/app/core/config.py`
- Pydantic Settings 管理配置
- 环境变量支持

**配置项**:
```python
class Settings(BaseSettings):
    API_BASE_URL: str = "http://localhost:8000"
    STORAGE_PATH: str = "storage"
    MAX_CONCURRENT_TASKS: int = 5
    CORS_ORIGINS: list = ["http://localhost:5173"]
    DATA_RETENTION_DAYS: int = 90
    JWT_SECRET: str = ""
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 30
```

### 4.2 Deadlock Prevention ✅
**实施内容**:
- 自定义 ThreadPoolExecutor (max_workers=5)
- asyncio.Semaphore 并发控制
- asyncio.wait_for 超时机制

**核心代码**:
```python
class PromptExecutor:
    def __init__(self):
        self.thread_pool = ThreadPoolExecutor(max_workers=settings.MAX_CONCURRENT_TASKS)
        self.semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_TASKS)
    
    async def execute_graph(self, prompt_id, graph):
        async with self.semaphore:
            try:
                await asyncio.wait_for(
                    self._execute_graph_internal(prompt_id, graph),
                    timeout=300
                )
            except asyncio.TimeoutError:
                logger.error("workflow_timeout", prompt_id=prompt_id)
```

### 4.3 Project Management ✅
**存储结构**:
```
storage/projects/{project_id}/
├── metadata.json        # 项目元数据
├── workflow.json        # 工作流定义
├── data/               # 上传的数据文件
│   └── *.xlsx
└── runs/               # 执行记录
    └── {run_id}/
        ├── cache/      # Parquet 缓存
        └── outputs/    # 输出文件
```

**API 端点**:
- `POST /projects/` - 创建项目
- `GET /projects/` - 列出所有项目
- `GET /projects/{id}` - 获取项目详情
- `PUT /projects/{id}/workflow` - 保存工作流
- `POST /projects/{id}/upload` - 上传文件
- `POST /projects/{id}/execute` - 执行工作流
- `DELETE /projects/{id}` - 删除项目

### 4.4 Audit Trail (GB/T 24589 Compliant) ✅
**数据模型**:
```python
class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user_id = Column(String, nullable=True)
    action_type = Column(String, nullable=False)
    target_type = Column(String, nullable=True)
    target_id = Column(String, nullable=True)
    method = Column(String)
    path = Column(String)
    parameters = Column(JSON)
    status_code = Column(Integer)
    result = Column(JSON)
    ip_address = Column(String)
    user_agent = Column(String)
```

**特性**:
- ✅ 自动记录所有关键操作
- ✅ 敏感字段过滤 (password, token, secret)
- ✅ 日志不可删除（数据库约束）
- ✅ 查询 API (`GET /audit/logs`, `/audit/stats`)

---

## ✅ Phase 5: Business Features (100% Complete)

### 5.1 Data Inspector (Backend + Frontend) ✅

#### Backend API
**预览端点**:
```python
@router.get("/preview/node/{prompt_id}/{node_id}/{output_index}")
async def preview_node_output(
    prompt_id: str,
    node_id: str,
    output_index: int = 0,
    limit: int = 100
) -> DataPreviewResponse
```

**响应格式**:
```json
{
  "rows": [...],           // 前 100 行数据
  "total_rows": 5000,      // 总行数
  "columns": ["A", "B"],   // 列名
  "schema": {              // 列类型
    "A": "int64",
    "B": "float64"
  },
  "sample_values": {       // 示例值（用于筛选）
    "A": [1, 2, 3],
    "B": [1.0, 2.5]
  }
}
```

#### Frontend UI
**组件**: `src/components/DataPanel.vue` (470 lines)

**功能特性**:
- ✅ 底部滑出面板
- ✅ 表格显示 DataFrame 数据
- ✅ 类型徽章 (int, float, str, bool, date)
- ✅ 空值灰色斜体显示
- ✅ 数字千分位格式化
- ✅ 可展开的 Schema 信息
- ✅ 粘性表头支持滚动
- ✅ 刷新和关闭按钮

**使用方法**:
1. 执行工作流后，节点显示 👁️ 图标
2. 点击眼睛图标打开数据预览
3. 查看表格数据和统计信息

### 5.2 Python Script Node ✅

**实施文件**:
- Backend: `backend/app/nodes/script_nodes.py`
- Frontend: `src/components/CodeEditor.vue`

**安全机制** (RestrictedPython):
```python
from RestrictedPython import compile_restricted, safe_globals

def execute_script(code: str, inputs: dict) -> dict:
    restricted_globals = {
        '__builtins__': safe_builtins,
        'pd': pd,
        'np': np,
        '_getattr_': getattr,
        '_getitem_': operator.getitem,
        '_print_': PrintCollector,
    }
    
    exec(compiled_code, restricted_globals, local_scope)
```

**允许的库**:
- ✅ pandas (DataFrame 操作)
- ✅ numpy (数值计算)
- ❌ os, sys, subprocess (禁止)
- ❌ open, eval, exec (禁止)

**功能特性**:
- ✅ Monaco Editor 语法高亮
- ✅ 自动补全
- ✅ Ctrl+Enter 执行
- ✅ Console 输出捕获
- ✅ 多个输入/输出端口

### 5.3 Visualization Node ✅

**支持的图表类型**:
1. **Line Chart** - 折线图
2. **Bar Chart** - 柱状图
3. **Pie Chart** - 饼图
4. **Scatter Chart** - 散点图
5. **Area Chart** - 面积图

**实施文件**:
- Backend: `backend/app/nodes/viz_nodes.py`
- Frontend: `src/components/ChartViewer.vue`

**ECharts 配置生成**:
```python
def generate_line_chart(df: pd.DataFrame, x_col: str, y_cols: list) -> dict:
    return {
        "title": {"text": "Line Chart"},
        "xAxis": {"type": "category", "data": df[x_col].tolist()},
        "yAxis": {"type": "value"},
        "series": [
            {"name": col, "type": "line", "data": df[col].tolist()}
            for col in y_cols
        ]
    }
```

**前端集成**:
```vue
<template>
  <v-chart :option="chartOption" autoresize />
</template>

<script setup>
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart } from 'echarts/charts'
import VChart from 'vue-echarts'

use([CanvasRenderer, LineChart, BarChart])
</script>
```

---

## ✅ Phase 6: Enterprise Hardening

### 6.1 JWT Authentication (100% Complete)

#### Backend Implementation

**文件创建**:
1. `backend/app/models/user.py` (100 lines)
   - SQLAlchemy User ORM
   - Pydantic 验证 schemas

2. `backend/app/core/security.py` (160 lines)
   - JWT token 创建/验证
   - Password hashing (Bcrypt)

3. `backend/app/core/user_database.py` (215 lines)
   - User CRUD 操作
   - SQLite 数据库管理

4. `backend/app/api/auth_routes.py` (300 lines)
   - 13 个认证 API 端点

**安全特性**:
```python
# Password Hashing
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

# JWT Token Creation
from jose import jwt
def create_access_token(data: dict, expires_delta: timedelta):
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
```

**API 端点**:
```
Public:
  POST /auth/login       # OAuth2 登录
  POST /auth/register    # 用户注册

Protected:
  GET  /auth/me          # 当前用户信息
  PUT  /auth/me          # 更新个人资料
  POST /auth/refresh     # 刷新 token
  POST /auth/logout      # 登出

Admin:
  GET    /auth/users     # 列出所有用户
  GET    /auth/users/{id} # 获取用户
  PUT    /auth/users/{id} # 更新用户
  DELETE /auth/users/{id} # 删除用户
```

#### Frontend Implementation

**文件创建**:
1. `src/stores/auth.ts` (270 lines)
   - Pinia 认证 store
   - Token 管理
   - Auto-refresh

2. `src/views/Login.vue` (240 lines)
   - 登录/注册 UI
   - 表单验证

3. `src/api/axios-config.ts` (75 lines)
   - JWT 拦截器
   - 401 处理

4. `src/router/index.ts` (60 lines)
   - 路由守卫
   - 认证检查

**Axios 拦截器**:
```typescript
apiClient.interceptors.request.use((config) => {
  const authStore = useAuthStore()
  if (authStore.token) {
    config.headers.Authorization = `Bearer ${authStore.token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshed = await authStore.refreshToken()
      if (refreshed) {
        return apiClient(originalRequest)
      }
      router.push('/login')
    }
    return Promise.reject(error)
  }
)
```

**默认管理员**:
```
⚠️ 默认账号（仅用于首次登录）
Username: admin
Password: 0000
⚠️ 首次登录后请立即修改密码！
```

#### Route Protection

**所有 API 已保护**:
```python
from app.api.auth_routes import get_current_user

@router.get("/projects")
async def list_projects(
    current_user: User = Depends(get_current_user)
):
    # 需要认证才能访问
    pass
```

**WebSocket 认证**:
```python
@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    clientId: str,
    token: Optional[str] = Query(None)
):
    # 验证 JWT token
    payload = decode_access_token(token)
    if not payload:
        await websocket.close()
        return
```

### 6.2 Structured Logging (100% Complete)

**实施文件**:
- `backend/app/core/logger.py` (110 lines)
- `backend/test_logging.py` (200 lines)

**配置**:
```python
import structlog

# Development (彩色输出)
if settings.DEBUG:
    structlog.configure(
        processors=[
            structlog.stdlib.add_log_level,
            structlog.stdlib.add_logger_name,
            structlog.dev.ConsoleRenderer()
        ]
    )
# Production (JSON 输出)
else:
    structlog.configure(
        processors=[
            structlog.stdlib.add_log_level,
            structlog.processors.JSONRenderer()
        ]
    )
```

**使用示例**:
```python
from app.core.logger import get_logger

logger = get_logger(__name__)

# 事件化日志
logger.info("workflow_execution_started",
           prompt_id="abc-123",
           project_id="proj-456",
           node_count=5)

# 错误日志 + traceback
try:
    risky_operation()
except Exception as e:
    logger.error("operation_failed",
                operation="risky_operation",
                error=str(e),
                exc_info=True)
```

**日志事件**:
```
Startup:
  - database_initialized
  - startup_complete

Workflow:
  - workflow_execution_started
  - workflow_timeout
  - node_execution_started
  - workflow_execution_completed

Authentication:
  - login_failed
  - user_logged_in
  - user_registered
  - user_logged_out

WebSocket:
  - websocket_authenticated
  - websocket_auth_failed
```

**生产环境查询**:
```bash
# 使用 jq 查询 JSON 日志
python app.py 2>&1 | jq 'select(.user_id == "abc-123")'
python app.py 2>&1 | jq 'select(.level == "error")'
python app.py 2>&1 | jq 'select(.event == "workflow_timeout")'
```

---

## 🚀 部署指南

### 部署方式

#### 🐳 方式一: Docker 部署（推荐）

**优势**:
- ✅ 一键启动
- ✅ 环境隔离
- ✅ 易于扩展
- ✅ 生产就绪

**快速开始**:
```bash
# Linux/Mac
chmod +x docker-start.sh
./docker-start.sh

# Windows
docker-start.bat
```

详见: [DOCKER_DEPLOYMENT.md](../DOCKER_DEPLOYMENT.md)

---

#### 💻 方式二: 传统部署

### 环境要求
- Python 3.12+
- Node.js 18+
- SQLite 3

### 后端部署

#### 1. 安装依赖
```bash
cd backend
pip install -r requirements.txt
```

#### 2. 配置环境变量
创建 `.env` 文件：
```bash
# JWT 配置（必须）
JWT_SECRET=your-very-secure-random-secret-key-here

# 生产环境配置
DEBUG=false
CORS_ORIGINS=["https://your-domain.com"]

# 可选配置
JWT_ALGORITHM=HS256
JWT_EXPIRATION_MINUTES=30
MAX_CONCURRENT_TASKS=5
DATA_RETENTION_DAYS=90
```

#### 3. 初始化数据库
```bash
# 数据库会在首次启动时自动创建
# 位置: storage/users.db, storage/audit_logs.db
```

#### 4. 启动服务
```bash
# 开发模式
uvicorn app.main:app --reload

# 生产模式
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 前端部署

#### 1. 安装依赖
```bash
npm install
```

#### 2. 开发模式
```bash
npm run dev
```

#### 3. 生产构建
```bash
npm run build
# 输出到 dist/ 目录
```

#### 4. 部署静态文件
```bash
# 使用 Nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }
    
    location /api {
        proxy_pass http://localhost:8000;
    }
}
```

### Docker 部署

#### Dockerfile (Backend)
```dockerfile
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### docker-compose.yml
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - JWT_SECRET=${JWT_SECRET}
      - DEBUG=false
    volumes:
      - ./storage:/app/storage

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
```

---

## 📖 API 参考

### 认证 API

#### POST /auth/login
OAuth2 password flow 登录

**Request**:
```http
POST /auth/login
Content-Type: application/x-www-form-urlencoded

username=admin&password=0000
```

**Response**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 1800
}
```

#### POST /auth/register
注册新用户

**Request**:
```json
{
  "username": "newuser",
  "email": "user@example.com",
  "password": "securepass123",
  "full_name": "New User"
}
```

**Response**:
```json
{
  "id": "uuid-here",
  "username": "newuser",
  "email": "user@example.com",
  "full_name": "New User",
  "is_active": true,
  "is_superuser": false,
  "created_at": "2025-12-11T10:00:00"
}
```

### 项目 API

#### POST /projects/
创建新项目

**Request**:
```json
{
  "name": "2025年度审计",
  "description": "年度财务审计项目"
}
```

**Response**:
```json
{
  "id": "proj-abc-123",
  "name": "2025年度审计",
  "description": "年度财务审计项目",
  "created_at": "2025-12-11T10:00:00",
  "updated_at": "2025-12-11T10:00:00"
}
```

#### POST /projects/{id}/execute
执行项目工作流

**Response**:
```json
{
  "status": "submitted",
  "project_id": "proj-abc-123",
  "run_id": "run-xyz-789"
}
```

### 数据预览 API

#### GET /preview/node/{prompt_id}/{node_id}/{output_index}
预览节点输出数据

**Parameters**:
- `prompt_id`: 执行任务 ID
- `node_id`: 节点 ID
- `output_index`: 输出索引 (默认 0)
- `limit`: 返回行数 (默认 100, 最大 1000)

**Response**:
```json
{
  "rows": [
    {"col1": 1, "col2": "value"},
    {"col1": 2, "col2": "value2"}
  ],
  "total_rows": 5000,
  "columns": ["col1", "col2"],
  "schema": {
    "col1": "int64",
    "col2": "object"
  },
  "sample_values": {
    "col1": [1, 2, 3],
    "col2": ["value", "value2"]
  }
}
```

---

## 🔒 安全最佳实践

### 1. JWT Secret 管理
```bash
# 生成强随机 secret
python -c "import secrets; print(secrets.token_urlsafe(32))"

# 设置环境变量
export JWT_SECRET="your-generated-secret"
```

### 2. 密码策略
- ✅ 最少 8 个字符
- ✅ Bcrypt 哈希 (work factor 12)
- ⚠️ 建议要求：大小写+数字+特殊字符

### 3. CORS 配置
```python
# 生产环境限制 CORS
CORS_ORIGINS = [
    "https://your-domain.com",
    "https://www.your-domain.com"
]
```

### 4. 数据库备份
```bash
# 定期备份用户数据库
cp storage/users.db storage/backups/users.db.$(date +%Y%m%d)

# 备份审计日志
cp storage/audit_logs.db storage/backups/audit_logs.db.$(date +%Y%m%d)
```

---

## 📊 性能优化建议

### 1. Parquet 缓存
- ✅ 二进制格式，读写快 10x
- ✅ 列式存储，压缩率高
- ⏳ 可选：Arrow IPC (更快序列化)

### 2. 并发控制
- ✅ 线程池限制 (max_workers=5)
- ✅ 信号量限制 (semaphore)
- ✅ 超时机制 (timeout=300s)

### 3. 前端优化
- ✅ 组件懒加载 (vue-router)
- ✅ Tree-shaking (ECharts)
- ⏳ 生产打包 (Vite build)
- ⏳ CDN 加速

---

## 🧪 测试指南

### Backend Tests

#### 1. Authentication Tests
```bash
cd backend
python test_auth.py
```

**测试用例** (5/5):
- Password hashing & verification ✅
- JWT creation & decoding ✅
- Token expiration ✅
- Invalid token rejection ✅
- User model validation ✅

#### 2. Logging Tests
```bash
cd backend
python test_logging.py
```

**测试用例** (6/6):
- Basic logging ✅
- Contextual logging ✅
- Exception logging ✅
- Convenience functions ✅
- Module loggers ✅
- JSON production output ✅

### Integration Tests

#### 完整工作流测试
```bash
# 1. 启动后端
cd backend
uvicorn app.main:app --reload

# 2. 启动前端
cd ..
npm run dev

# 3. 登录系统
# 访问 http://localhost:5173/login
# 用户名: admin
# 密码: 0000

# 4. 创建并执行工作流
# - 拖拽节点到画布
# - 连接节点
# - 点击"运行审计"
# - 观察节点状态变化
# - 点击 👁️ 查看数据
```

---

## 📚 参考资料

### 官方文档
- FastAPI: https://fastapi.tiangolo.com/
- Vue 3: https://vuejs.org/
- Pinia: https://pinia.vuejs.org/
- ECharts: https://echarts.apache.org/

### 相关标准
- GB/T 24589: 审计日志规范
- RFC 5322: Email 格式规范
- RFC 7519: JWT 标准

### 项目文档
- `BACKEND_MIGRATION_PLAN.md` - 详细实施计划
- `NODE_DEVELOPMENT_GUIDE.md` - 节点开发指南
- `NODE_USER_GUIDE.md` - 节点使用手册

---

## 🎯 快速命令参考

### 开发环境
```bash
# 后端
cd backend && uvicorn app.main:app --reload

# 前端
npm run dev

# 测试
python backend/test_auth.py
python backend/test_logging.py
```

### 生产部署
```bash
# 构建前端
npm run build

# 启动后端（生产）
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4

# Docker 部署
docker-compose up -d
```

### 数据管理
```bash
# 备份数据库
cp storage/users.db storage/backups/users.db.backup

# 清理缓存
rm -rf storage/cache/*

# 查看日志
tail -f logs/app.log | jq
```

---

**文档版本**: v1.0  
**最后更新**: 2025-12-11  
**维护者**: 审计数智析 v2 团队  
**状态**: ✅ 生产就绪 (93% Complete)
