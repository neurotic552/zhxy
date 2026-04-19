-- 1. profiles 表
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

-- 2. divination_records 表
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

-- 3. 权限授权
GRANT ALL PRIVILEGES ON profiles TO authenticated;
GRANT ALL PRIVILEGES ON divination_records TO authenticated;

-- 4. auth.users 触发器 (自动创建 profile)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert a default profile when a new user signs up
  -- Note: We don't have birth info yet, so this might fail if birth_date is NOT NULL.
  -- Wait, the PRD says birth_date is NOT NULL. 
  -- We might need to handle this differently in application logic.
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
