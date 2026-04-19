## 1. 架构设计

```mermaid
graph TD
    A[User Browser] --> B[React Frontend]
    B --> C[Astrology API]
    B --> D[Supabase SDK]
    D --> E[Supabase Auth]
    D --> F[Supabase DB]

    subgraph "Frontend Layer"
        B
    end

    subgraph "External Services"
        C
    end

    subgraph "Supabase BaaS"
        E
        F
    end
```

## 2. 技术描述

* **Frontend**: React\@18 + TypeScript\@5 + Vite\@5 + Tailwind CSS\@3

* **3D**: @react-three/fiber\@8 + @react-three/drei\@9 + @react-three/postprocessing\@2 + three\@0.160

* **UI**: lucide-react\@0.460

* **Initialization Tool**: vite-init

* **Backend**: None（直接通过Supabase SDK与BaaS通信）

* **Database**: Supabase（PostgreSQL）

## 3. 路由定义

| Route       | Purpose               |
| ----------- | --------------------- |
| /           | 主页，全屏3D星轨与浮动输入窗       |
| /divination | 起卦界面，维度撕裂转场后进入        |
| /profile    | 个人档案页，需登录，展示出生信息与历史记录 |
| /login      | 登录页，手机号+短信验证码为主       |

## 4. API 定义（外部占星API）

### 4.1 获取实时行星位置

```http
GET https://api.freeastroapi.com/planets/tropical?date=2026-04-14&time=12:00&lat=39.9&lon=116.4
```

Query参数：

| 名称   | 类型     | 必需 | 描述              |
| ---- | ------ | -- | --------------- |
| date | string | 是  | 日期，格式YYYY-MM-DD |
| time | string | 是  | 时间，格式HH:MM（UTC） |
| lat  | number | 否  | 纬度，默认39.9       |
| lon  | number | 否  | 经度，默认116.4      |

Response示例：

```json
{
  "data": [
    {
      "name": "Sun",
      "longitude": 24.15,
      "retrograde": false
    },
    {
      "name": "Moon",
      "longitude": 178.32,
      "retrograde": false
    }
  ]
}
```

## 5. 服务端架构图

无自建后端，前端通过Supabase客户端SDK直接与Supabase服务通信，遵循Supabase安全规则。

## 6. 数据模型

### 6.1 实体关系图

```mermaid
erDiagram
    profiles ||--o{ divination_records : creates

    profiles {
        uuid id PK
        uuid user_id FK
        date birth_date
        time birth_time
        boolean time_unknown
        string sun_sign
        string asc_sign
        json planets_snapshot
        timestamp created_at
        timestamp updated_at
    }

    divination_records {
        uuid id PK
        uuid user_id FK
        string type "today | question"
        string question
        json hexagram
        string result_text
        timestamp created_at
    }
```

### 6.2 数据定义语言

**profiles表**

```sql
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    birth_date DATE NOT NULL,
    birth_time TIME,
    time_unknown BOOLEAN DEFAULT false,
    sun_sign VARCHAR(20),
    asc_sign VARCHAR(20),
    planets_snapshot JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_birth_date ON profiles(birth_date);

-- RLS策略
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "用户只能查看自己的档案" ON profiles
    FOR ALL USING (auth.uid() = user_id);
```

**divination\_records表**

```sql
CREATE TABLE divination_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(10) CHECK (type IN ('today', 'question')),
    question TEXT,
    hexagram JSONB NOT NULL,
    result_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_divination_user_id ON divination_records(user_id);
CREATE INDEX idx_divination_created_at ON divination_records(created_at DESC);

-- RLS策略
ALTER TABLE divination_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "用户只能查看自己的记录" ON divination_records
    FOR ALL USING (auth.uid() = user_id);
```

**权限授权**

```sql
-- 匿名用户只读（无需）
-- 认证用户全权限
GRANT ALL PRIVILEGES ON profiles TO authenticated;
GRANT ALL PRIVILEGES ON divination_records TO authenticated;
```

**初始化示例数据（可选）**

```sql
INSERT INTO profiles (user_id, birth_date, birth_time, time_unknown, sun_sign, asc_sign, planets_snapshot)
VALUES (
    '00000000-0000-0000-0000-000000000000',
    '1995-03-21',
    '14:30:00',
    false,
    'Aries',
    'Leo',
    '{"Sun": {"longitude": 0.5, "retrograde": false}}'::jsonb
);
```

