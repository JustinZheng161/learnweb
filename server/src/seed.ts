import dotenv from 'dotenv';
dotenv.config();

import { db, initDatabase } from './database';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

initDatabase();

// 清空现有数据
db.exec(`
  DELETE FROM voice_notes;
  DELETE FROM forum_reply_likes;
  DELETE FROM forum_replies;
  DELETE FROM forum_posts;
  DELETE FROM comment_likes;
  DELETE FROM comments;
  DELETE FROM notes;
  DELETE FROM users;
`);

console.log('已清空旧数据，开始注入种子数据...\n');

// ========== 创建用户 ==========
const passwordHash = bcrypt.hashSync('123456', 10);

const users = [
  { id: uuidv4(), username: 'admin', email: 'admin@learn.com', role: 'admin', bio: '平台管理员，负责维护社区秩序和内容审核。', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20teal%20color%20robot%20mascot%20avatar%20flat%20design%20minimalist&image_size=square' },
  { id: uuidv4(), username: '代码手艺人', email: 'coder@learn.com', role: 'user', bio: 'CS 大三在读，沉迷算法无法自拔，偶尔写写博客记录学习心得。座右铭：代码是最好的老师。', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20style%20male%20programmer%20character%20wearing%20hoodie%20teal%20theme&image_size=square' },
  { id: uuidv4(), username: 'AI探索者', email: 'aiexplorer@learn.com', role: 'user', bio: '数据科学研二学生，研究方向：NLP与大模型应用。每天都在和 GPU 赛跑。', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20style%20female%20scientist%20character%20with%20glasses%20teal%20lab%20coat&image_size=square' },
  { id: uuidv4(), username: '前端小匠', email: 'frontend@learn.com', role: 'user', bio: '三年前端开发经验，React/Vue 双修选手。热衷于把复杂的概念讲清楚。', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20style%20male%20developer%20character%20with%20headphones%20coding%20teal%20theme&image_size=square' },
  { id: uuidv4(), username: '英语加油站', email: 'english@learn.com', role: 'user', bio: '英语专业大四，正在备战考研。整理笔记是复习的最佳方式，分享出来一起进步！', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20style%20female%20student%20character%20with%20books%20warm%20teal%20theme&image_size=square' },
  { id: uuidv4(), username: '云原生少年', email: 'cloudnative@learn.com', role: 'user', bio: '软件工程专业，全栈 + DevOps 爱好者。正在探索 K8s 和微服务架构的奥秘。', avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20style%20male%20tech%20character%20with%20cloud%20icon%20teal%20modern%20design&image_size=square' },
];

const insertUser = db.prepare(`INSERT INTO users (id, username, email, password_hash, avatar, bio, role) VALUES (?, ?, ?, ?, ?, ?, ?)`);
for (const u of users) {
  insertUser.run(u.id, u.username, u.email, passwordHash, u.avatar, u.bio, u.role);
}
console.log(`✓ 创建了 ${users.length} 个用户（密码均为 123456）`);

// ========== 创建笔记 ==========
const notes = [
  {
    id: uuidv4(), user_id: users[1].id, title: 'Python 数据结构与算法笔记',
    category: '学习笔记', tags: '["Python","算法","数据结构"]', file_type: 'markdown', view_count: 238,
    content: `# Python 数据结构与算法笔记

## 1. 基本数据结构

### 1.1 列表 (List)
Python 列表是最常用的数据结构之一，底层实现是动态数组。

\`\`\`python
# 列表操作时间复杂度
# 索引访问: O(1)
# 追加元素: O(1) 均摊
# 插入元素: O(n)
# 删除元素: O(n)
# 搜索元素: O(n)

my_list = [1, 2, 3, 4, 5]
my_list.append(6)        # O(1)
my_list.insert(0, 0)     # O(n)
my_list.pop()             # O(1)
my_list.pop(0)            # O(n)
\`\`\`

### 1.2 字典 (Dict)
字典基于哈希表实现，查找效率极高。

\`\`\`python
# 字典操作时间复杂度
# 插入: O(1) 平均
# 查找: O(1) 平均
# 删除: O(1) 平均

scores = {"数学": 95, "英语": 88, "物理": 92}
scores["化学"] = 90  # O(1)
print(scores.get("数学", 0))  # O(1)
\`\`\`

### 1.3 集合 (Set)
集合基于哈希表实现，元素唯一且无序。

\`\`\`python
a = {1, 2, 3, 4}
b = {3, 4, 5, 6}
print(a & b)   # 交集: {3, 4}
print(a | b)   # 并集: {1, 2, 3, 4, 5, 6}
print(a - b)   # 差集: {1, 2}
\`\`\`

## 2. 排序算法

### 2.1 快速排序
\`\`\`python
def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)
\`\`\`

### 2.2 归并排序
\`\`\`python
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

def merge(left, right):
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result
\`\`\`

## 3. 常见面试题

### 两数之和
\`\`\`python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
\`\`\`

### 反转链表
\`\`\`python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    prev = None
    curr = head
    while curr:
        next_temp = curr.next
        curr.next = prev
        prev = curr
        curr = next_temp
    return prev
\`\`\`

> 💡 **学习建议**：刷题不在多，在于理解每种数据结构的特性和适用场景，建议配合 LeetCode 进行练习。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '深度学习基础：神经网络入门',
    category: '学习笔记', tags: '["深度学习","神经网络","机器学习"]', file_type: 'markdown', view_count: 186,
    content: `# 深度学习基础：神经网络入门

## 1. 什么是神经网络？

神经网络是一种受生物神经系统启发的计算模型，由大量的节点（神经元）相互连接构成。

### 1.1 单个神经元
$$y = f(\\sum_{i=1}^{n} w_i x_i + b)$$

其中：
- $x_i$ 是输入
- $w_i$ 是权重
- $b$ 是偏置
- $f$ 是激活函数

### 1.2 常见激活函数

| 激活函数 | 公式 | 特点 |
|---------|------|------|
| Sigmoid | $\\sigma(x) = \\frac{1}{1+e^{-x}}$ | 输出范围 (0,1)，易梯度消失 |
| Tanh | $\\tanh(x) = \\frac{e^x - e^{-x}}{e^x + e^{-x}}$ | 输出范围 (-1,1)，零中心化 |
| ReLU | $f(x) = \\max(0, x)$ | 计算简单，缓解梯度消失 |

## 2. 前向传播

\`\`\`python
import numpy as np

class NeuralNetwork:
    def __init__(self, layers):
        self.weights = []
        self.biases = []
        for i in range(len(layers) - 1):
            w = np.random.randn(layers[i], layers[i+1]) * 0.01
            b = np.zeros((1, layers[i+1]))
            self.weights.append(w)
            self.biases.append(b)
    
    def sigmoid(self, x):
        return 1 / (1 + np.exp(-np.clip(x, -500, 500)))
    
    def forward(self, X):
        self.activations = [X]
        for i in range(len(self.weights)):
            z = self.activations[-1] @ self.weights[i] + self.biases[i]
            a = self.sigmoid(z)
            self.activations.append(a)
        return self.activations[-1]
\`\`\`

## 3. 反向传播算法

反向传播是训练神经网络的核心算法，通过链式法则计算梯度。

$$\\frac{\\partial L}{\\partial w_{ij}} = \\frac{\\partial L}{\\partial z_j} \\cdot \\frac{\\partial z_j}{\\partial w_{ij}} = \\delta_j \\cdot a_i$$

## 4. 实践建议

1. **数据预处理**：标准化输入数据，加速训练收敛
2. **学习率选择**：从 0.001 开始尝试，配合学习率调度器
3. **正则化**：使用 Dropout 和 L2 正则化防止过拟合
4. **批次大小**：通常 32-128 是较好的选择
5. **早停策略**：监控验证集损失，防止过拟合`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: 'React Hooks 完全指南',
    category: '学习笔记', tags: '["React","Hooks","前端"]', file_type: 'markdown', view_count: 342,
    content: `# React Hooks 完全指南

## 1. useState

\`useState\` 是最基本的 Hook，用于在函数组件中添加状态。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>当前计数: {count}</p>
      <button onClick={() => setCount(count + 1)}>+1</button>
      <button onClick={() => setCount(prev => prev - 1)}>-1</button>
    </div>
  );
}
\`\`\`

## 2. useEffect

\`useEffect\` 用于处理副作用，如数据获取、订阅等。

\`\`\`tsx
import { useState, useEffect } from 'react';

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    
    async function fetchUser() {
      setLoading(true);
      try {
        const res = await fetch(\`/api/users/\${userId}\`);
        const data = await res.json();
        if (!cancelled) {
          setUser(data);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    
    fetchUser();
    
    // 清理函数，防止组件卸载后更新状态
    return () => { cancelled = true; };
  }, [userId]); // 依赖项变化时重新执行

  if (loading) return <p>加载中...</p>;
  return <div>{user?.name}</div>;
}
\`\`\`

## 3. useContext

\`useContext\` 用于消费 Context，避免 props 逐层传递。

\`\`\`tsx
import { createContext, useContext, useState } from 'react';

const ThemeContext = createContext('light');

function App() {
  const [theme, setTheme] = useState('light');
  return (
    <ThemeContext.Provider value={theme}>
      <Toolbar />
    </ThemeContext.Provider>
  );
}

function Toolbar() {
  const theme = useContext(ThemeContext);
  return <div className={theme}>当前主题: {theme}</div>;
}
\`\`\`

## 4. useReducer

适用于复杂状态逻辑，是 \`useState\` 的替代方案。

\`\`\`tsx
function todoReducer(state, action) {
  switch (action.type) {
    case 'add':
      return [...state, { id: Date.now(), text: action.text, done: false }];
    case 'toggle':
      return state.map(todo =>
        todo.id === action.id ? { ...todo, done: !todo.done } : todo
      );
    case 'delete':
      return state.filter(todo => todo.id !== action.id);
    default:
      return state;
  }
}
\`\`\`

## 5. 自定义 Hook

\`\`\`tsx
function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    const valueToStore = value instanceof Function ? value(storedValue) : value;
    setStoredValue(valueToStore);
    window.localStorage.setItem(key, JSON.stringify(valueToStore));
  };

  return [storedValue, setValue] as const;
}
\`\`\`

> 📝 **总结**：Hooks 让函数组件拥有了类组件的全部能力，同时代码更简洁、逻辑复用更方便。`
  },
  {
    id: uuidv4(), user_id: users[4].id, title: '考研英语高频词汇整理（一）',
    category: '考试复习', tags: '["英语","考研","词汇"]', file_type: 'markdown', view_count: 156,
    content: `# 考研英语高频词汇整理（一）

## 核心词汇表

### A 组

| 单词 | 音标 | 词性 | 释义 | 例句 |
|------|------|------|------|------|
| abstract | /ˈæbstrækt/ | adj./n. | 抽象的；摘要 | The concept is too abstract for beginners. |
| accelerate | /əkˈseləreɪt/ | v. | 加速，促进 | The government should accelerate economic reforms. |
| accommodate | /əˈkɒmədeɪt/ | v. | 容纳；适应；提供住宿 | The hotel can accommodate up to 500 guests. |
| acknowledge | /əkˈnɒlɪdʒ/ | v. | 承认；感谢 | He acknowledged his mistake publicly. |
| adequate | /ˈædɪkwət/ | adj. | 充足的，适当的 | The supply is adequate for our needs. |
| advocate | /ˈædvəkeɪt/ | v./n. | 提倡；倡导者 | She advocates for equal rights. |
| aggregate | /ˈæɡrɪɡət/ | v./adj. | 聚集；总计的 | The aggregate score determines the winner. |
| allocate | /ˈæləkeɪt/ | v. | 分配，拨出 | The budget was allocated to different departments. |

### B 组

| 单词 | 音标 | 词性 | 释义 | 例句 |
|------|------|------|------|------|
| barrier | /ˈbæriə(r)/ | n. | 障碍，屏障 | Language can be a barrier to communication. |
| bias | /ˈbaɪəs/ | n./v. | 偏见；使有偏见 | The study was criticized for its bias. |
| boom | /buːm/ | n./v. | 繁荣；迅速发展 | The tech industry experienced a boom. |
| boundary | /ˈbaʊndri/ | n. | 边界，界限 | We need to respect personal boundaries. |

### C 组

| 单词 | 音标 | 词性 | 释义 | 例句 |
|------|------|------|------|------|
| campaign | /kæmˈpeɪn/ | n./v. | 运动；竞选活动 | The campaign raised awareness about climate change. |
| capacity | /kəˈpæsəti/ | n. | 能力；容量 | The stadium has a capacity of 80,000. |
| category | /ˈkætəɡəri/ | n. | 类别，种类 | Books are organized by category. |
| challenge | /ˈtʃælɪndʒ/ | n./v. | 挑战；质疑 | This is a challenging problem to solve. |
| circumstance | /ˈsɜːkəmstəns/ | n. | 环境，情况 | Under the circumstances, we had no choice. |
| collaborate | /kəˈlæbəreɪt/ | v. | 合作，协作 | The two companies decided to collaborate on the project. |
| commodity | /kəˈmɒdəti/ | n. | 商品，日用品 | Oil is a valuable commodity. |
| comprehensive | /ˌkɒmprɪˈhensɪv/ | adj. | 全面的，综合的 | The report provides a comprehensive analysis. |

## 记忆技巧

1. **词根词缀法**：如 \`ab-\` 表示"离开"，\`-tract\` 表示"拉"，所以 \`abstract\` = "拉出来" → 抽象的
2. **联想记忆法**：将单词与具体场景关联
3. **间隔重复法**：按照遗忘曲线安排复习时间
4. **语境记忆法**：通过例句理解单词用法

> 📖 每天记忆 20-30 个单词，配合阅读真题巩固，坚持三个月会有显著提升！`
  },
  {
    id: uuidv4(), user_id: users[5].id, title: 'Docker 与 Kubernetes 入门实践',
    category: '项目文档', tags: '["Docker","Kubernetes","云原生","DevOps"]', file_type: 'markdown', view_count: 278,
    content: `# Docker 与 Kubernetes 入门实践

## 1. Docker 基础

### 1.1 什么是 Docker？
Docker 是一个开源的应用容器引擎，让开发者可以打包应用及其依赖到一个可移植的容器中。

### 1.2 Dockerfile 编写

\`\`\`dockerfile
# Node.js 应用 Dockerfile 示例
FROM node:18-alpine

WORKDIR /app

# 复制依赖文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制应用代码
COPY . .

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "dist/index.js"]
\`\`\`

### 1.3 常用 Docker 命令

\`\`\`bash
# 构建镜像
docker build -t my-app:1.0 .

# 运行容器
docker run -d -p 3000:3000 --name my-app my-app:1.0

# 查看运行中的容器
docker ps

# 查看日志
docker logs -f my-app

# 进入容器
docker exec -it my-app /bin/sh

# 停止并删除容器
docker stop my-app && docker rm my-app
\`\`\`

## 2. Docker Compose

\`\`\`yaml
version: '3.8'
services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=db
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=myapp
      - POSTGRES_USER=admin
      - POSTGRES_PASSWORD=secret
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
\`\`\`

## 3. Kubernetes 基础

### 3.1 核心概念

| 概念 | 说明 |
|------|------|
| Pod | 最小部署单元，包含一个或多个容器 |
| Service | 提供稳定的网络端点 |
| Deployment | 声明式管理 Pod 的副本数 |
| ConfigMap | 存储非敏感配置 |
| Secret | 存储敏感信息（密码、密钥等） |

### 3.2 Deployment 配置示例

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
      - name: my-app
        image: my-app:1.0
        ports:
        - containerPort: 3000
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
\`\`\`

## 4. 最佳实践

1. **镜像优化**：使用多阶段构建减小镜像体积
2. **安全扫描**：使用 Trivy 等工具扫描镜像漏洞
3. **资源限制**：为容器设置合理的 CPU 和内存限制
4. **日志收集**：使用 EFK/ELK 栈集中管理日志
5. **监控告警**：Prometheus + Grafana 监控集群状态`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: '线性代数期末复习笔记',
    category: '考试复习', tags: '["线性代数","数学","期末"]', file_type: 'markdown', view_count: 198,
    content: `# 线性代数期末复习笔记

## 第一章 行列式

### 1.1 行列式的性质

1. 行列式与其转置行列式相等：$|A| = |A^T|$
2. 互换两行（列），行列式变号
3. 某行（列）的公因子可以提出来
4. 某行（列）加上另一行（列）的 k 倍，行列式不变

### 1.2 计算方法

**二阶行列式：**
$$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad - bc$$

**三阶行列式（萨鲁斯法则）：**
$$\\begin{vmatrix} a_1 & a_2 & a_3 \\\\ b_1 & b_2 & b_3 \\\\ c_1 & c_2 & c_3 \\end{vmatrix} = a_1b_2c_3 + a_2b_3c_1 + a_3b_1c_2 - a_3b_2c_1 - a_2b_1c_3 - a_1b_3c_2$$

## 第二章 矩阵

### 2.1 矩阵运算

\`\`\`
加法：A + B（同型矩阵对应元素相加）
数乘：kA（每个元素乘以 k）
乘法：(AB)_{ij} = Σ a_{ik} * b_{kj}
转置：(A^T)_{ij} = A_{ji}
\`\`\`

### 2.2 逆矩阵

矩阵 A 可逆的充要条件：$|A| \\neq 0$

求逆方法：
1. **伴随矩阵法**：$A^{-1} = \\frac{1}{|A|} A^*$
2. **初等变换法**：$[A | I] \\xrightarrow{行变换} [I | A^{-1}]$

### 2.3 矩阵的秩

- 行阶梯形矩阵中非零行的个数称为矩阵的秩
- $r(A) \\leq \\min(m, n)$
- $r(AB) \\leq \\min(r(A), r(B))$

## 第三章 向量

### 3.1 线性相关性

向量组 $\\alpha_1, \\alpha_2, ..., \\alpha_m$ 线性相关的充要条件：
- 齐次方程组 $Ax = 0$ 有非零解
- $r(A) < m$

### 3.2 极大线性无关组

- 向量组的极大线性无关组包含的向量个数称为向量组的秩
- 等价向量组具有相同的秩

## 第四章 线性方程组

### 齐次方程组 $Ax = 0$

- 有非零解的充要条件：$r(A) < n$
- 基础解系含 $n - r(A)$ 个解向量

### 非齐次方程组 $Ax = b$

- 有解的充要条件：$r(A) = r(A|b)$
- 唯一解的充要条件：$r(A) = r(A|b) = n$
- 无穷多解的充要条件：$r(A) = r(A|b) < n$

> 📝 考试重点：行列式计算、矩阵求逆、线性方程组求解，建议多做往年真题！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: 'TypeScript 高级类型技巧',
    category: '学习笔记', tags: '["TypeScript","类型系统","前端"]', file_type: 'markdown', view_count: 312,
    content: `# TypeScript 高级类型技巧

## 1. 条件类型

\`\`\`typescript
type IsString<T> = T extends string ? true : false;

type A = IsString<string>;  // true
type B = IsString<number>;  // false

// 提取函数返回类型
type ReturnType<T> = T extends (...args: any[]) => infer R ? R : never;

type Fn = () => string;
type Result = ReturnType<Fn>;  // string
\`\`\`

## 2. 映射类型

\`\`\`typescript
// 将所有属性变为可选
type Partial<T> = {
  [P in keyof T]?: T[P];
};

// 将所有属性变为只读
type Readonly<T> = {
  readonly [P in keyof T]: T[P];
};

// 实际应用：API 响应包装
type ApiResponse<T> = {
  data: T;
  status: number;
  message: string;
};

type UserResponse = ApiResponse<User>;
type NoteResponse = ApiResponse<Note>;
\`\`\`

## 3. 模板字面量类型

\`\`\`typescript
type EventName = 'click' | 'scroll' | 'mousemove';
type EventHandler = \`on\${Capitalize<EventName>}\`;
// 'onClick' | 'onScroll' | 'onMousemove'

type CSSProperty = 'margin' | 'padding';
type CSSDirection = 'top' | 'right' | 'bottom' | 'left';
type CSSSpacing = \`\${CSSProperty}-\${CSSDirection}\`;
// 'margin-top' | 'margin-right' | ... | 'padding-left'
\`\`\`

## 4. 实用工具类型

\`\`\`typescript
// Pick - 选取部分属性
type UserBasic = Pick<User, 'id' | 'username' | 'email'>;

// Omit - 排除部分属性
type UserWithoutPassword = Omit<User, 'password_hash'>;

// Record - 构造键值对类型
type UserRoles = Record<string, 'admin' | 'user' | 'moderator'>;

// Extract / Exclude
type T = 'a' | 'b' | 'c';
type OnlyA = Extract<T, 'a' | 'b'>;  // 'a' | 'b'
type NotA = Exclude<T, 'a'>;          // 'b' | 'c'
\`\`\`

## 5. 类型守卫

\`\`\`typescript
interface Fish { swim(): void; }
interface Bird { fly(): void; }

function isFish(pet: Fish | Bird): pet is Fish {
  return (pet as Fish).swim !== undefined;
}

function move(pet: Fish | Bird) {
  if (isFish(pet)) {
    pet.swim();  // TypeScript 知道这里是 Fish
  } else {
    pet.fly();   // TypeScript 知道这里是 Bird
  }
}
\`\`\`

## 6. 泛型约束

\`\`\`typescript
// 确保对象有某个属性
type HasId = { id: string };
function findById<T extends HasId>(items: T[], id: string): T | undefined {
  return items.find(item => item.id === id);
}

// keyof 约束
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}
\`\`\`

> 💡 掌握这些高级类型技巧，能让你的 TypeScript 代码更加类型安全和优雅。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: 'Transformer 架构详解',
    category: '学习笔记', tags: '["Transformer","NLP","深度学习"]', file_type: 'markdown', view_count: 425,
    content: `# Transformer 架构详解

## 1. 概述

Transformer 是由 Google 在 2017 年论文 "Attention Is All You Need" 中提出的架构，彻底改变了 NLP 领域。

## 2. 自注意力机制

### 2.1 缩放点积注意力

$$\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$$

其中：
- $Q$ (Query): 查询矩阵
- $K$ (Key): 键矩阵
- $V$ (Value): 值矩阵
- $d_k$: 键的维度

### 2.2 多头注意力

\`\`\`python
import torch
import torch.nn as nn
import math

class MultiHeadAttention(nn.Module):
    def __init__(self, d_model, num_heads):
        super().__init__()
        self.d_model = d_model
        self.num_heads = num_heads
        self.d_k = d_model // num_heads
        
        self.W_q = nn.Linear(d_model, d_model)
        self.W_k = nn.Linear(d_model, d_model)
        self.W_v = nn.Linear(d_model, d_model)
        self.W_o = nn.Linear(d_model, d_model)
    
    def forward(self, Q, K, V, mask=None):
        batch_size = Q.size(0)
        
        # 线性变换并分头
        Q = self.W_q(Q).view(batch_size, -1, self.num_heads, self.d_k).transpose(1, 2)
        K = self.W_k(K).view(batch_size, -1, self.num_heads, self.d_k).transpose(1, 2)
        V = self.W_v(V).view(batch_size, -1, self.num_heads, self.d_k).transpose(1, 2)
        
        # 计算注意力
        scores = torch.matmul(Q, K.transpose(-2, -1)) / math.sqrt(self.d_k)
        if mask is not None:
            scores = scores.masked_fill(mask == 0, -1e9)
        attn = torch.softmax(scores, dim=-1)
        context = torch.matmul(attn, V)
        
        # 合并多头
        context = context.transpose(1, 2).contiguous().view(batch_size, -1, self.d_model)
        return self.W_o(context)
\`\`\`

## 3. 位置编码

由于 Transformer 没有循环结构，需要额外的位置信息：

$$PE_{(pos, 2i)} = \\sin\\left(\\frac{pos}{10000^{2i/d_{model}}}\\right)$$
$$PE_{(pos, 2i+1)} = \\cos\\left(\\frac{pos}{10000^{2i/d_{model}}}\\right)$$

## 4. Encoder-Decoder 结构

### Encoder 层
1. 多头自注意力
2. 残差连接 + Layer Norm
3. 前馈网络 (FFN)
4. 残差连接 + Layer Norm

### Decoder 层
1. 带掩码的多头自注意力
2. 交叉注意力 (关注 Encoder 输出)
3. 前馈网络 (FFN)

## 5. 现代变体

| 模型 | 类型 | 特点 |
|------|------|------|
| BERT | Encoder-only | 双向注意力，适合理解任务 |
| GPT | Decoder-only | 因果注意力，适合生成任务 |
| T5 | Encoder-Decoder | 统一文本到文本框架 |

> 🎯 Transformer 已成为现代 AI 的基础架构，理解其原理对于深入学习大模型至关重要。`
  },
  {
    id: uuidv4(), user_id: users[4].id, title: '英语写作高分句型总结',
    category: '考试复习', tags: '["英语","写作","句型"]', file_type: 'markdown', view_count: 167,
    content: `# 英语写作高分句型总结

## 一、开头段句型

### 引出话题
- **In recent years, there has been a growing concern over...** 
  近年来，人们对...日益关注

- **With the rapid development of technology, ... has become an integral part of our daily life.**
  随着科技的快速发展，...已成为我们日常生活中不可或缺的一部分

- **It is universally acknowledged that...**
  众所周知...

- **There is a heated debate over whether...**
  关于是否...存在激烈的争论

### 表达观点
- **From my perspective, I firmly believe that...**
  在我看来，我坚信...

- **As far as I am concerned, ...**
  就我而言...

## 二、主体段句型

### 列举原因
- **There are several reasons accounting for this phenomenon.**
  有几个原因可以解释这一现象。

- **The primary reason is that... Furthermore, ... Last but not least, ...**
  主要原因是...此外...最后但同样重要的是...

### 举例说明
- **A case in point is that...**
  一个恰当的例子是...

- **Take ... as an example, ...**
  以...为例...

- **According to a recent survey conducted by..., ...**
  根据...最近进行的一项调查...

### 对比论证
- **In contrast to..., ...**
  与...相比...

- **While some people argue that..., others hold the opposite view.**
  虽然一些人认为...，但其他人持相反观点。

- **On the one hand, ... On the other hand, ...**
  一方面...另一方面...

## 三、结尾段句型

### 总结归纳
- **In conclusion, / To sum up, / All in all, ...**
  总之...

- **Taking all these factors into consideration, we may safely arrive at the conclusion that...**
  考虑到所有这些因素，我们可以有把握地得出结论...

### 提出建议
- **It is imperative that effective measures should be taken to...**
  迫切需要采取有效措施来...

- **Only in this way can we...**
  只有这样我们才能...

### 展望未来
- **I am confident that with joint efforts, ... will have a brighter future.**
  我相信通过共同努力，...将有更光明的未来。

## 四、高级表达替换

| 普通表达 | 高级替换 |
|---------|---------|
| think | maintain / contend / assert |
| important | crucial / vital / paramount |
| more and more | an increasing number of / a growing number of |
| very | exceedingly / remarkably / extraordinarily |
| good | beneficial / favorable / advantageous |
| bad | detrimental / adverse / unfavorable |

> 📝 背诵这些句型并灵活运用，能显著提升英语写作水平和考试分数！`
  },
  {
    id: uuidv4(), user_id: users[5].id, title: 'Git 工作流与团队协作最佳实践',
    category: '项目文档', tags: '["Git","协作","版本控制"]', file_type: 'markdown', view_count: 203,
    content: `# Git 工作流与团队协作最佳实践

## 1. Git 分支策略

### Git Flow 模型

\`\`\`
main (production)
  └── develop (development)
       ├── feature/user-auth
       ├── feature/payment
       └── release/v1.2.0
  └── hotfix/critical-bug
\`\`\`

### 分支命名规范
\`\`\`
feature/功能描述    # 新功能开发
bugfix/问题描述     # Bug 修复
hotfix/紧急修复    # 生产环境紧急修复
release/版本号     # 发布分支
\`\`\`

## 2. Commit 规范

### Conventional Commits

\`\`\`
<type>(<scope>): <subject>

<body>

<footer>
\`\`\`

**Type 类型：**
- \`feat\`: 新功能
- \`fix\`: Bug 修复
- \`docs\`: 文档更新
- \`style\`: 代码格式（不影响功能）
- \`refactor\`: 重构
- \`test\`: 测试相关
- \`chore\`: 构建/工具变动

**示例：**
\`\`\`
feat(auth): add JWT token refresh mechanism

- Implement automatic token refresh before expiration
- Add refresh token rotation for security
- Handle network errors during refresh

Closes #123
\`\`\`

## 3. 常用 Git 命令

### 日常操作
\`\`\`bash
# 创建并切换分支
git checkout -b feature/new-feature

# 暂存更改
git stash
git stash pop

# 交互式暂存
git add -p

# 修改上一次提交
git commit --amend

# 查看分支图
git log --graph --oneline --all
\`\`\`

### 协作操作
\`\`\`bash
# 拉取最新代码并变基
git pull --rebase origin develop

# 推送分支
git push -u origin feature/new-feature

# 合并分支（保留合并记录）
git merge --no-ff feature/new-feature

# 变基（保持线性历史）
git rebase develop
\`\`\`

### 冲突解决
\`\`\`bash
# 查看冲突文件
git status

# 解决冲突后
git add <resolved-file>
git rebase --continue  # 如果是 rebase 中
# 或
git commit             # 如果是 merge 中
\`\`\`

## 4. Code Review 要点

1. **代码质量**：命名规范、逻辑清晰、无重复代码
2. **安全性**：无硬编码密钥、SQL 注入防护、XSS 防护
3. **性能**：避免 N+1 查询、合理使用缓存
4. **测试**：关键逻辑有单元测试覆盖
5. **文档**：复杂逻辑有注释说明

## 5. .gitignore 模板

\`\`\`
# 依赖
node_modules/
__pycache__/
*.pyc

# 环境变量
.env
.env.local

# 编译产物
dist/
build/
*.o

# IDE
.vscode/
.idea/
*.swp

# 系统文件
.DS_Store
Thumbs.db

# 日志
*.log
logs/
\`\`\`

> 🔧 良好的 Git 工作流是团队高效协作的基础，建议团队统一规范并严格执行。`
  },
  // ===== 小学 =====
  {
    id: uuidv4(), user_id: users[2].id, title: '小学语文 — 古诗词精选', category: '小学', tags: '语文,古诗,背诵', file_type: 'markdown', view_count: 89,
    content: `# 小学必背古诗词

## 一年级

### 《咏鹅》骆宾王
> 鹅，鹅，鹅，曲项向天歌。白毛浮绿水，红掌拨清波。

### 《春晓》孟浩然
> 春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。

## 二年级

### 《静夜思》李白
> 床前明月光，疑是地上霜。举头望明月，低头思故乡。

### 《登鹳雀楼》王之涣
> 白日依山尽，黄河入海流。欲穷千里目，更上一层楼。

## 三年级

### 《望庐山瀑布》李白
> 日照香炉生紫烟，遥看瀑布挂前川。飞流直下三千尺，疑是银河落九天。

### 《绝句》杜甫
> 两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，门泊东吴万里船。

## 四年级

### 《题西林壁》苏轼
> 横看成岭侧成峰，远近高低各不同。不识庐山真面目，只缘身在此山中。

## 五年级

### 《泊船瓜洲》王安石
> 京口瓜洲一水间，钟山只隔数重山。春风又绿江南岸，明月何时照我还。

## 六年级

### 《七律·长征》毛泽东
> 红军不怕远征难，万水千山只等闲。五岭逶迤腾细浪，乌蒙磅礴走泥丸。

> 📖 古诗词是中华文化的瑰宝，每天背诵一首，积累文学素养。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '小学数学 — 四则运算与应用题', category: '小学', tags: '数学,运算,应用题', file_type: 'markdown', view_count: 76,
    content: `# 小学数学核心知识点

## 1. 四则运算

### 运算顺序
**先乘除，后加减，有括号先算括号**

\`\`\`
例题：(3 + 5) × 2 - 4 ÷ 2
= 8 × 2 - 2
= 16 - 2
= 14
\`\`\`

### 分数运算

\`\`\`
同分母：a/c + b/c = (a+b)/c
异分母：a/c + b/d = (ad + bc) / cd

例：2/3 + 1/4 = 8/12 + 3/12 = 11/12
\`\`\`

## 2. 常见应用题

### 行程问题
**路程 = 速度 × 时间**

\`\`\`
例：小明每分钟走60米，从家到学校要走15分钟，求距离。
解：60 × 15 = 900（米）
答：小明家到学校有900米。
\`\`\`

### 工程问题
**工作量 = 效率 × 时间**

\`\`\`
例：甲单独做要5天，乙单独做要10天，合做几天完成？
解：甲效率 = 1/5，乙效率 = 1/10
合做效率 = 1/5 + 1/10 = 3/10
合做天数 = 1 ÷ 3/10 = 10/3 ≈ 3.33天
\`\`\`

### 鸡兔同笼

\`\`\`
例：鸡和兔共35只，脚共94只，各几只？
解：设兔x只，则鸡(35-x)只
4x + 2(35-x) = 94
4x + 70 - 2x = 94
2x = 24
x = 12（兔），35-12 = 23（鸡）
\`\`\`

> 💡 画线段图是解决应用题的好帮手！`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '小学英语 — 常用单词与句型', category: '小学', tags: '英语,单词,句型', file_type: 'markdown', view_count: 65,
    content: `# 小学英语基础

## 1. 常用单词分类

### 颜色 Colors
| 英文 | 中文 | 英文 | 中文 |
|------|------|------|------|
| red | 红色 | blue | 蓝色 |
| green | 绿色 | yellow | 黄色 |
| black | 黑色 | white | 白色 |
| orange | 橙色 | purple | 紫色 |

### 动物 Animals
| 英文 | 中文 | 英文 | 中文 |
|------|------|------|------|
| cat | 猫 | dog | 狗 |
| fish | 鱼 | bird | 鸟 |
| rabbit | 兔子 | monkey | 猴子 |
| elephant | 大象 | tiger | 老虎 |

### 食物 Food
| 英文 | 中文 | 英文 | 中文 |
|------|------|------|------|
| apple | 苹果 | banana | 香蕉 |
| rice | 米饭 | bread | 面包 |
| milk | 牛奶 | water | 水 |

## 2. 基本句型

### 问候
- Hello! / Hi! — 你好！
- Good morning! — 早上好！
- How are you? — 你好吗？— I'm fine, thank you.

### 自我介绍
- My name is Tom. — 我叫Tom。
- I'm 10 years old. — 我10岁。
- I like playing football. — 我喜欢踢足球。

### 日常对话
- What time is it? — 几点了？— It's 3 o'clock.
- Where is the book? — 书在哪？— It's on the desk.
- Can I have some water? — 我能喝点水吗？— Sure, here you are.

> 💡 每天学3个新单词，一年就能掌握1000+词汇！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '小学科学 — 自然现象与实验', category: '小学', tags: '科学,自然,实验', file_type: 'markdown', view_count: 52,
    content: `# 小学科学知识

## 1. 植物的生长

### 种子发芽的条件
- **水分**：种子吸水膨胀
- **适宜温度**：太冷太热都不行
- **空气**：需要氧气呼吸

### 植物的器官
- **根**：吸收水分和矿物质
- **茎**：运输水分和养分
- **叶**：光合作用，制造养分
- **花**：传粉受精
- **果实**：保护种子
- **种子**：繁殖后代

## 2. 天气与气候

### 天气现象
| 现象 | 原因 |
|------|------|
| 下雨 | 水蒸气遇冷凝结成小水滴，聚集成云，变重后落下 |
| 下雪 | 云中水蒸气在0°C以下直接凝华成冰晶 |
| 彩虹 | 阳光穿过空气中的小水滴发生折射和反射 |
| 雾 | 近地面水蒸气遇冷凝结 |

### 天气符号
- ☀️ 晴天
- ☁️ 多云
- 🌧️ 雨天
- ❄️ 雪天
- ⛈️ 雷阵雨

## 3. 简单实验

### 浮沉实验
\`\`\`
材料：水盆、各种小物品（石头、木块、铁钉、橡皮泥、乒乓球）
步骤：
1. 预测哪些会浮，哪些会沉
2. 逐一放入水中观察
3. 记录结果

结论：密度比水小的物体浮，密度比水大的物体沉
\`\`\`

### 影子实验
\`\`\`
材料：手电筒、白纸、小玩偶
步骤：
1. 关灯，用手电筒照射玩偶
2. 改变手电筒角度，观察影子变化
3. 改变距离，观察影子大小

结论：光源角度改变，影子方向改变；距离越近，影子越大
\`\`\`

> 🔬 科学就在我们身边，多观察、多思考、多动手！`
  },
  // ===== 初中 =====
  {
    id: uuidv4(), user_id: users[2].id, title: '初中数学 — 一次函数与二次函数', category: '初中', tags: '数学,函数,图像', file_type: 'markdown', view_count: 112,
    content: `# 初中数学 — 函数

## 1. 一次函数

### 定义
$y = kx + b$（$k \\neq 0$）

- $k$：斜率（决定直线的倾斜程度）
- $b$：截距（直线与y轴交点）

### 图像特征

| 条件 | 图像特征 |
|------|----------|
| $k > 0$ | 直线从左下到右上（递增） |
| $k < 0$ | 直线从左上到右下（递减） |
| $b > 0$ | 直线与y轴交于正半轴 |
| $b = 0$ | 直线过原点（正比例函数） |
| $b < 0$ | 直线与y轴交于负半轴 |

### 求解析式

\`\`\`
已知一次函数过点(1, 3)和(2, 5)，求解析式。

解：设 y = kx + b
代入两点：
  3 = k + b  ... (1)
  5 = 2k + b ... (2)
(2) - (1): k = 2
代入(1): b = 1
∴ y = 2x + 1
\`\`\`

## 2. 二次函数

### 定义
$y = ax^2 + bx + c$（$a \\neq 0$）

### 三种形式

| 形式 | 表达式 | 特点 |
|------|--------|------|
| 一般式 | $y = ax^2 + bx + c$ | 直接读出c（y轴截距） |
| 顶点式 | $y = a(x-h)^2 + k$ | 顶点 $(h, k)$ |
| 交点式 | $y = a(x-x_1)(x-x_2)$ | 与x轴交点 $x_1, x_2$ |

### 顶点坐标公式

$$h = -\\frac{b}{2a}, \\quad k = \\frac{4ac - b^2}{4a}$$

### 图像特征

- $a > 0$：开口向上（有最小值）
- $a < 0$：开口向下（有最大值）
- $|a|$ 越大，开口越小

\`\`\`
例题：y = x² - 4x + 3
顶点：h = -(-4)/(2×1) = 2
      k = (4×1×3 - 16)/(4×1) = -1
顶点坐标：(2, -1)
对称轴：x = 2
\`\`\`

> 💡 函数图像是数形结合的关键，多画图多练习！`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '初中物理 — 力与运动', category: '初中', tags: '物理,力,运动', file_type: 'markdown', view_count: 98,
    content: `# 初中物理 — 力与运动

## 1. 牛顿第一定律（惯性定律）

**一切物体在没有受到外力作用的时候，总保持匀速直线运动状态或静止状态。**

### 惯性
- 一切物体都有惯性
- 惯性大小只与**质量**有关，质量越大惯性越大
- 惯性与速度无关！

## 2. 力的三要素

- **大小**
- **方向**
- **作用点**

### 常见力

| 力 | 公式 | 方向 |
|------|------|------|
| 重力 | $G = mg$ | 竖直向下 |
| 弹力 | $F = kx$ | 与形变方向相反 |
| 摩擦力 | $f = \\mu N$ | 与运动方向相反 |

## 3. 二力平衡

**条件**：同一物体、大小相等、方向相反、同一直线

\`\`\`
例题：一个重50N的物体放在水平桌面上，求支持力。
解：物体静止，二力平衡
支持力 N = G = 50N，方向竖直向上
\`\`\`

## 4. 压强

$$p = \\frac{F}{S}$$

- $p$：压强（Pa）
- $F$：压力（N）
- $S$：受力面积（m²）

### 液体压强

$$p = \\rho g h$$

\`\`\`
例题：水池深2m，求池底受到的压强。
解：p = ρgh = 1000 × 10 × 2 = 20000 Pa = 2×10⁴ Pa
\`\`\`

## 5. 浮力

$$F_{浮} = \\rho_{液} g V_{排}$$

**阿基米德原理**：浸在液体中的物体受到向上的浮力，浮力大小等于物体排开液体的重力。

> 🔬 物理是一门实验科学，理解概念比死记公式更重要！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '初中化学 — 元素与化学方程式', category: '初中', tags: '化学,元素,方程式', file_type: 'markdown', view_count: 85,
    content: `# 初中化学 — 基础知识

## 1. 常见元素符号

| 元素 | 符号 | 原子序数 | 元素 | 符号 | 原子序数 |
|------|------|----------|------|------|----------|
| 氢 | H | 1 | 氧 | O | 8 |
| 碳 | C | 6 | 氮 | N | 7 |
| 钠 | Na | 11 | 铁 | Fe | 26 |
| 铜 | Cu | 29 | 锌 | Zn | 30 |
| 钙 | Ca | 20 | 铝 | Al | 13 |

## 2. 化学方程式书写

### 步骤
1. 写出反应物和生成物的化学式
2. 配平（等号两边各原子数目相等）
3. 标注反应条件和状态符号

### 重要化学方程式

\`\`\`
1. 铁在氧气中燃烧：
   3Fe + 2O₂ →点燃→ Fe₃O₄

2. 实验室制氧气（加热高锰酸钾）：
   2KMnO₄ →加热→ K₂MnO₄ + MnO₂ + O₂↑

3. 碳酸钙与盐酸反应：
   CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑

4. 铁与硫酸铜反应：
   Fe + CuSO₄ → FeSO₄ + Cu（铁钉变红）

5. 氢气燃烧：
   2H₂ + O₂ →点燃→ 2H₂O
\`\`\`

## 3. 化学计算

### 相对分子质量
$H_2O$ 的相对分子质量 = $1 \\times 2 + 16 = 18$

### 质量守恒定律
**参加化学反应的各物质质量总和等于反应后各物质质量总和**

\`\`\`
例题：4g氢气与32g氧气完全反应，生成多少克水？
解：根据质量守恒，生成水 = 4 + 32 = 36g
验算：2H₂ + O₂ → 2H₂O
      4   32   36  ✓
\`\`\`

> 🧪 化学方程式必须配平，这是化学计算的基础！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '初中英语 — 时态总结', category: '初中', tags: '英语,时态,语法', file_type: 'markdown', view_count: 92,
    content: `# 初中英语 — 八大时态

## 1. 一般现在时

**用法**：经常性、习惯性动作；客观事实

\`\`\`
肯定：I/You/We/They + V原形    He/She/It + V-s/es
否定：don't + V原形            doesn't + V原形
疑问：Do + 主语 + V原形?       Does + 主语 + V原形?

例：She goes to school every day.
   Does she go to school every day?
   She doesn't go to school every day.
\`\`\`

## 2. 一般过去时

**用法**：过去发生的动作

\`\`\`
规则变化：+ ed
  work → worked    play → played
  study → studied  stop → stopped

不规则变化（常见）：
  go → went    come → came    take → took
  eat → ate    see → saw      do → did
  is/am → was  are → were     have → had
\`\`\`

## 3. 一般将来时

**用法**：将要发生的动作

\`\`\`
will + V原形：I will help you.
be going to + V原形：I am going to visit Beijing.
\`\`\`

## 4. 现在进行时

**用法**：正在进行的动作

\`\`\`
be (am/is/are) + V-ing
例：I am reading a book now.
   Look! The children are playing football.
\`\`\`

## 5. 过去进行时

**用法**：过去某时正在进行

\`\`\`
was/were + V-ing
例：I was sleeping when he called.
\`\`\`

## 6. 现在完成时

**用法**：过去发生，对现在有影响

\`\`\`
have/has + 过去分词
例：I have already finished my homework.
   She has lived here for 5 years.

标志词：already, yet, ever, never, since, for
\`\`\`

## 7. 被动语态

\`\`\`
be + 过去分词
一般现在时：English is spoken worldwide.
一般过去时：The window was broken yesterday.
一般将来时：The meeting will be held tomorrow.
\`\`\`

## 8. 时态对比表

| 时态 | 结构 | 时间标志词 |
|------|------|------------|
| 一般现在 | V/V-s | every day, usually, always |
| 一般过去 | V-ed | yesterday, last week, ago |
| 一般将来 | will V | tomorrow, next week |
| 现在进行 | be + V-ing | now, look, listen |
| 现在完成 | have + pp | already, yet, since, for |

> 💡 判断时态的关键是找**时间标志词**！`
  },
  // ===== 高中 =====
  {
    id: uuidv4(), user_id: users[2].id, title: '高中数学 — 函数与导数', category: '高中', tags: '数学,函数,导数', file_type: 'markdown', view_count: 135,
    content: `# 高中数学 — 函数与导数

## 1. 函数的基本性质

### 单调性
- 递增：$x_1 < x_2 \\Rightarrow f(x_1) < f(x_2)$
- 递减：$x_1 < x_2 \\Rightarrow f(x_1) > f(x_2)$

### 奇偶性
- 奇函数：$f(-x) = -f(x)$（关于原点对称）
- 偶函数：$f(-x) = f(x)$（关于y轴对称）

## 2. 指数与对数

### 指数运算法则
\`\`\`
aᵐ × aⁿ = aᵐ⁺ⁿ
(aᵐ)ⁿ = aᵐⁿ
a⁰ = 1 (a≠0)
a⁻ⁿ = 1/aⁿ
\`\`\`

### 对数运算法则
\`\`\`
log_a(MN) = log_a(M) + log_a(N)
log_a(M/N) = log_a(M) - log_a(N)
log_a(Mⁿ) = n·log_a(M)
换底公式：log_a(b) = ln(b)/ln(a)
\`\`\`

### 常用对数
- $\\lg 2 ≈ 0.301$
- $\\lg 3 ≈ 0.477$
- $\\ln e = 1$

## 3. 导数应用

### 求单调区间

\`\`\`
例题：求 f(x) = x³ - 3x 的单调区间。
解：f'(x) = 3x² - 3 = 3(x+1)(x-1)
令 f'(x) > 0：x < -1 或 x > 1（递增）
令 f'(x) < 0：-1 < x < 1（递减）
\`\`\`

### 求极值

\`\`\`
例题：求 f(x) = x³ - 3x 的极值。
解：f'(x) = 3x² - 3 = 0，x = ±1
f(-1) = -1+3 = 2（极大值）
f(1) = 1-3 = -2（极小值）
\`\`\`

### 求最值（闭区间）

\`\`\`
例题：求 f(x) = x³ - 3x 在 [-2, 3] 上的最值。
解：极值点 x = -1, 1（都在区间内）
f(-2) = -8+6 = -2
f(-1) = 2（极大）
f(1) = -2（极小）
f(3) = 27-9 = 18
最大值 = 18，最小值 = -2
\`\`\`

> 💡 导数是高考压轴题的常考内容，务必熟练掌握！`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '高中数学 — 三角函数', category: '高中', tags: '三角函数,正弦,余弦', file_type: 'markdown', view_count: 128,
    content: `# 高中数学 — 三角函数

## 1. 基本三角函数

### 定义（单位圆）
- $\\sin \\theta = y$（纵坐标）
- $\\cos \\theta = x$（横坐标）
- $\\tan \\theta = \\frac{y}{x} = \\frac{\\sin \\theta}{\\cos \\theta}$

### 特殊值表

| 角度 | 0° | 30° | 45° | 60° | 90° |
|------|-----|-----|-----|-----|-----|
| sin | 0 | 1/2 | $\\frac{\\sqrt{2}}{2}$ | $\\frac{\\sqrt{3}}{2}$ | 1 |
| cos | 1 | $\\frac{\\sqrt{3}}{2}$ | $\\frac{\\sqrt{2}}{2}$ | 1/2 | 0 |
| tan | 0 | $\\frac{\\sqrt{3}}{3}$ | 1 | $\\sqrt{3}$ | 不存在 |

## 2. 常用公式

### 诱导公式（口诀：奇变偶不变，符号看象限）

\`\`\`
sin(π - α) = sin α       cos(π - α) = -cos α
sin(π + α) = -sin α      cos(π + α) = -cos α
sin(π/2 - α) = cos α     cos(π/2 - α) = sin α
sin(π/2 + α) = cos α     cos(π/2 + α) = -sin α
\`\`\`

### 和差公式

\`\`\`
sin(α ± β) = sin α cos β ± cos α sin β
cos(α ± β) = cos α cos β ∓ sin α sin β
tan(α ± β) = (tan α ± tan β) / (1 ∓ tan α tan β)
\`\`\`

### 二倍角公式

\`\`\`
sin 2α = 2 sin α cos α
cos 2α = cos²α - sin²α = 2cos²α - 1 = 1 - 2sin²α
tan 2α = 2tanα / (1 - tan²α)
\`\`\`

### 辅助角公式

$$a\\sin x + b\\cos x = \\sqrt{a^2+b^2} \\sin(x + \\varphi)$$

其中 $\\tan \\varphi = \\frac{b}{a}$

## 3. 正弦型函数

$$y = A\\sin(\\omega x + \\varphi) + k$$

- $A$：振幅
- $\\omega$：角频率（周期 $T = \\frac{2\\pi}{\\omega}$）
- $\\varphi$：初相
- $k$：偏移量

> 💡 特殊值表必须背熟，这是所有三角题的基础！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '高中物理 — 电磁学基础', category: '高中', tags: '物理,电场,磁场', file_type: 'markdown', view_count: 118,
    content: `# 高中物理 — 电磁学

## 1. 库仑定律

$$F = k\\frac{Q_1 Q_2}{r^2}$$

其中 $k = 9 \\times 10^9 \\, N \\cdot m^2/C^2$

## 2. 电场强度

### 定义式
$$E = \\frac{F}{q}$$

### 点电荷电场
$$E = k\\frac{Q}{r^2}$$

### 匀强电场
$$E = \\frac{U}{d}$$

## 3. 电势与电势差

- 电势差（电压）：$U_{AB} = \\varphi_A - \\varphi_B$
- 电场力做功：$W = qU_{AB} = qEd$

## 4. 电路基础

### 欧姆定律
$$I = \\frac{U}{R}$$

### 电阻定律
$$R = \\rho \\frac{L}{S}$$

- $\\rho$：电阻率
- $L$：导体长度
- $S$：横截面积

### 电功率
$$P = UI = I^2R = \\frac{U^2}{R}$$

## 5. 安培力

$$F = BIL\\sin\\theta$$

- $B$：磁感应强度（T）
- $I$：电流（A）
- $L$：导体长度（m）

### 洛伦兹力

$$F = qvB\\sin\\theta$$

方向用**左手定则**判断。

## 6. 法拉第电磁感应定律

$$\\varepsilon = N\\frac{\\Delta \\Phi}{\\Delta t} = N \\frac{B \\cdot \\Delta S}{\\Delta t}$$

导体切割磁力线：
$$\\varepsilon = BLv$$

> ⚡ 电磁学是高中物理的难点，画好受力分析图是关键！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '高中英语 — 阅读理解技巧', category: '高中', tags: '英语,阅读,技巧', file_type: 'markdown', view_count: 105,
    content: `# 高中英语 — 阅读理解技巧

## 1. 题型分类

### 细节理解题
**特征**：According to the passage... / Which of the following is true?

**技巧**：
1. 定位关键词在原文中的位置
2. 对比选项与原文，注意同义替换
3. 警惕偷换概念、以偏概全

### 主旨大意题
**特征**：What is the main idea? / The best title is...

**技巧**：
1. 关注首段和各段首句
2. 注意转折词（but, however, yet）
3. 排除过于宽泛或过于具体的选项

### 推理判断题
**特征**：It can be inferred that... / The author implies...

**技巧**：
1. 答案不会直接出现在原文中
2. 根据原文信息进行合理推断
3. 注意作者的语气和态度词

### 词义猜测题
**特征**：The underlined word "..." probably means...

**技巧**：
1. 利用上下文语境
2. 注意同位语、定语从句的解释
3. 利用转折、因果关系推断

## 2. 高频词汇

### 学术类词汇
| 单词 | 含义 | 单词 | 含义 |
|------|------|------|------|
| analyze | 分析 | approach | 方法 |
| significant | 重要的 | establish | 建立 |
| demonstrate | 证明 | fundamental | 基本的 |
| consequently | 因此 | furthermore | 此外 |
| nevertheless | 然而 | approximately | 大约 |

### 态度类词汇
| 赞同 | 中立 | 反对 |
|------|------|------|
| positive | neutral | negative |
| supportive | objective | critical |
| favorable | indifferent | skeptical |
| approving | ambiguous | disapproving |

## 3. 解题步骤

\`\`\`
第一步：读题干，标记关键词
第二步：带着问题读文章
第三步：定位原文对应段落
第四步：对比选项，选出答案
第五步：检查是否与主旨一致
\`\`\`

> 📝 阅读理解占分最多，每天坚持练习2篇，提升最快！`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '高中生物 — 细胞与遗传', category: '高中', tags: '生物,细胞,DNA', file_type: 'markdown', view_count: 95,
    content: `# 高中生物 — 细胞与遗传

## 1. 细胞的结构

### 细胞器功能

| 细胞器 | 功能 |
|--------|------|
| 线粒体 | 有氧呼吸主要场所（"动力工厂"） |
| 叶绿体 | 光合作用场所 |
| 内质网 | 蛋白质加工、脂质合成 |
| 高尔基体 | 蛋白质加工、分类、包装 |
| 核糖体 | 蛋白质合成场所 |
| 溶酶体 | 消化（"酶仓库"） |

### 细胞膜的结构——流动镶嵌模型
- 磷脂双分子层为基本骨架
- 蛋白质镶嵌、贯穿或覆盖
- 结构特点：**流动性**
- 功能特点：**选择透过性**

## 2. 细胞呼吸

### 有氧呼吸

\`\`\`
总反应式：
C₆H₁₂O₆ + 6H₂O + 6O₂ → 6CO₂ + 12H₂O + 能量

三个阶段：
1. 糖酵解（细胞质基质）：葡萄糖 → 2丙酮酸 + 2ATP
2. 丙酮酸氧化（线粒体基质）：产生CO₂和[H]
3. 电子传递链（线粒体内膜）：产生大量ATP
\`\`\`

### 无氧呼吸

\`\`\`
动物：C₆H₁₂O₆ → 2C₃H₆O₃（乳酸）+ 2ATP
植物：C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ + 2ATP
\`\`\`

## 3. 遗传规律

### 分离定律（孟德尔第一定律）

一对等位基因在形成配子时彼此分离。

\`\`\`
例：Aa × Aa
后代基因型：AA : Aa : aa = 1 : 2 : 1
后代表现型：显性 : 隐性 = 3 : 1
\`\`\`

### 自由组合定律（孟德尔第二定律）

非同源染色体上的非等位基因自由组合。

\`\`\`
例：AaBb × AaBb
后代性状比：9:3:3:1
\`\`\`

### DNA复制

- **半保留复制**
- **解旋 → 复制 → 旋合**
- 边解旋边复制

\`\`\`
亲代DNA：  A-T
           G-C
           ↓ 复制
子代DNA1：A-T    子代DNA2：T-A
           G-C              C-G
\`\`\`

> 🧬 遗传题是高考生物的重点，画遗传图解是解题关键！`
  },
  // ===== 大学高等数学 =====
  {
    id: uuidv4(), user_id: users[2].id, title: '高等数学 — 极限与连续性', category: '高等数学', tags: '极限,连续,ε-δ', file_type: 'markdown', view_count: 88,
    content: `# 极限与连续性

## 1. 数列极限

**定义**：数列 $\\{a_n\\}$ 收敛于 $L$，记作 $\\lim_{n\\to\\infty} a_n = L$，当且仅当：

$$\\forall \\varepsilon > 0,\\; \\exists N \\in \\mathbb{N},\\; \\text{当 } n > N \\text{ 时}, |a_n - L| < \\varepsilon$$

### 常用极限

| 极限 | 值 | 条件 |
|------|-----|------|
| $\\lim_{n\\to\\infty} \\frac{1}{n^p}$ | $0$ | $p > 0$ |
| $\\lim_{n\\to\\infty} q^n$ | $0$ | $|q| < 1$ |
| $\\lim_{n\\to\\infty} (1+\\frac{1}{n})^n$ | $e$ | — |
| $\\lim_{x\\to 0} \\frac{\\sin x}{x}$ | $1$ | — |

## 2. 函数极限

### ε-δ 定义

$$\\lim_{x \\to x_0} f(x) = L \\iff \\forall \\varepsilon > 0, \\exists \\delta > 0, \\text{当 } 0 < |x - x_0| < \\delta \\text{ 时}, |f(x) - L| < \\varepsilon$$

### 极限运算法则

若 $\\lim f(x) = A$，$\\lim g(x) = B$，则：

- $\\lim [f(x) \\pm g(x)] = A \\pm B$
- $\\lim [f(x) \\cdot g(x)] = A \\cdot B$
- $\\lim \\frac{f(x)}{g(x)} = \\frac{A}{B}$（$B \\neq 0$）

### 洛必达法则（L'Hôpital）

当 $\\frac{0}{0}$ 或 $\\frac{\\infty}{\\infty}$ 型未定式时：

$$\\lim \\frac{f(x)}{g(x)} = \\lim \\frac{f'(x)}{g'(x)}$$

## 3. 连续性

函数 $f(x)$ 在 $x_0$ 处连续的三个条件：

\`\`\`
1. f(x₀) 有定义
2. lim(x→x₀) f(x) 存在
3. lim(x→x₀) f(x) = f(x₀)
\`\`\`

### 间断点分类

| 类型 | 特征 | 例子 |
|------|------|------|
| 可去间断点 | 极限存在但不等于函数值 | $f(x) = \\frac{\\sin x}{x}$ 在 $x=0$ |
| 跳跃间断点 | 左右极限存在但不相等 | 符号函数 $\\text{sgn}(x)$ |
| 第二类间断点 | 至少一侧极限不存在 | $f(x) = \\frac{1}{x}$ 在 $x=0$ |

> 💡 **零点定理**：若 $f$ 在 $[a,b]$ 连续且 $f(a) \\cdot f(b) < 0$，则 $\\exists \\xi \\in (a,b)$ 使得 $f(\\xi) = 0$。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '高等数学 — 导数与微分', category: '高等数学', tags: '导数,微分,链式法则', file_type: 'markdown', view_count: 76,
    content: `# 导数与微分

## 1. 导数定义

$$f'(x_0) = \\lim_{\\Delta x \\to 0} \\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x} = \\lim_{h \\to 0} \\frac{f(x_0+h) - f(x_0)}{h}$$

## 2. 基本求导公式

| 函数 | 导数 |
|------|------|
| $x^n$ | $nx^{n-1}$ |
| $\\sin x$ | $\\cos x$ |
| $\\cos x$ | $-\\sin x$ |
| $e^x$ | $e^x$ |
| $\\ln x$ | $\\frac{1}{x}$ |
| $\\tan x$ | $\\sec^2 x$ |
| $\\arcsin x$ | $\\frac{1}{\\sqrt{1-x^2}}$ |

## 3. 求导法则

### 链式法则（Chain Rule）

若 $y = f(g(x))$，则：

$$\\frac{dy}{dx} = f'(g(x)) \\cdot g'(x)$$

\`\`\`python
# Python 符号求导示例
from sympy import *

x = symbols('x')
f = sin(x**2)
print(diff(f, x))  # 输出: 2*x*cos(x**2)
\`\`\`

### 隐函数求导

对方程 $F(x, y) = 0$ 两边对 $x$ 求导，解出 $\\frac{dy}{dx}$。

**例**：$x^2 + y^2 = 1$，求 $y'$

$$2x + 2y \\cdot y' = 0 \\implies y' = -\\frac{x}{y}$$

## 4. 微分

$$dy = f'(x) \\, dx$$

微分是函数增量的线性主部，当 $\\Delta x \\to 0$ 时：

$$\\Delta y = f'(x_0)\\Delta x + o(\\Delta x) = dy + o(\\Delta x)$$

> 💡 微分形式不变性：无论 $x$ 是自变量还是中间变量，$dy = f'(x)dx$ 的形式不变。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '高等数学 — 积分学', category: '高等数学', tags: '不定积分,定积分,换元法', file_type: 'markdown', view_count: 65,
    content: `# 积分学

## 1. 不定积分

$$\\int f(x) \\, dx = F(x) + C$$

其中 $F'(x) = f(x)$，$C$ 为任意常数。

### 基本积分公式

| 被积函数 | 积分结果 |
|----------|----------|
| $x^n$（$n \\neq -1$） | $\\frac{x^{n+1}}{n+1} + C$ |
| $\\frac{1}{x}$ | $\\ln\|x\| + C$ |
| $e^x$ | $e^x + C$ |
| $\\sin x$ | $-\\cos x + C$ |
| $\\cos x$ | $\\sin x + C$ |
| $\\sec^2 x$ | $\\tan x + C$ |
| $\\frac{1}{1+x^2}$ | $\\arctan x + C$ |
| $\\frac{1}{\\sqrt{1-x^2}}$ | $\\arcsin x + C$ |

## 2. 积分技巧

### 第一类换元法（凑微分）

$$\\int f(g(x)) g'(x) \\, dx = \\int f(u) \\, du \\quad (u = g(x))$$

### 第二类换元法

常用代换：
- 含 $\\sqrt{a^2 - x^2}$：令 $x = a\\sin t$
- 含 $\\sqrt{a^2 + x^2}$：令 $x = a\\tan t$
- 含 $\\sqrt{x^2 - a^2}$：令 $x = a\\sec t$

### 分部积分

$$\\int u \\, dv = uv - \\int v \\, du$$

口诀：**反对幂指三**（按优先级选 $u$）

## 3. 定积分

### 牛顿-莱布尼茨公式

$$\\int_a^b f(x) \\, dx = F(b) - F(a)$$

### 定积分性质

- 线性性：$\\int_a^b [\\alpha f + \\beta g] = \\alpha \\int_a^b f + \\beta \\int_a^b g$
- 区间可加性：$\\int_a^b = \\int_a^c + \\int_c^b$
- 若 $f(x) \\leq g(x)$，则 $\\int_a^b f \\leq \\int_a^b g$

\`\`\`python
# Python 数值积分
from scipy import integrate
import numpy as np

result, error = integrate.quad(lambda x: np.sin(x), 0, np.pi)
print(f"∫₀^π sin(x) dx = {result:.6f}")  # ≈ 2.000000
\`\`\`

> 💡 **变上限积分**：$\\Phi(x) = \\int_a^x f(t) dt$，则 $\\Phi'(x) = f(x)$。这是微积分基本定理的核心。`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '高等数学 — 级数', category: '高等数学', tags: '级数,泰勒展开,幂级数', file_type: 'markdown', view_count: 52,
    content: `# 级数

## 1. 数项级数

### 收敛的必要条件

若 $\\sum_{n=1}^{\\infty} a_n$ 收敛，则 $\\lim_{n\\to\\infty} a_n = 0$。

⚠️ 注意：$\\lim a_n = 0$ **不能**推出级数收敛（如调和级数 $\\sum \\frac{1}{n}$ 发散）。

### 常用判别法

| 判别法 | 适用条件 | 结论 |
|--------|----------|------|
| 比值判别法 | $\\lim \\frac{a_{n+1}}{a_n} = \\rho$ | $\\rho < 1$ 收敛，$\\rho > 1$ 发散 |
| 根值判别法 | $\\lim \\sqrt[n]{a_n} = \\rho$ | $\\rho < 1$ 收敛，$\\rho > 1$ 发散 |
| 比较判别法 | $0 \\leq a_n \\leq b_n$ | $\\sum b_n$ 收敛 $\\Rightarrow$ $\\sum a_n$ 收敛 |
| 积分判别法 | $f(n) = a_n$，$f$ 递减非负 | $\\int_1^\\infty f(x)dx$ 与 $\\sum a_n$ 同敛散 |

## 2. Taylor 展开

$$f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(x_0)}{n!}(x - x_0)^n$$

### 常用 Taylor 级数（$x_0 = 0$）

\`\`\`
e^x = 1 + x + x²/2! + x³/3! + ...
sin x = x - x³/3! + x⁵/5! - ...
cos x = 1 - x²/2! + x⁴/4! - ...
1/(1-x) = 1 + x + x² + x³ + ...    (|x| < 1)
ln(1+x) = x - x²/2 + x³/3 - ...    (|x| ≤ 1, x ≠ -1)
\`\`\`

## 3. 幂级数

$$\\sum_{n=0}^{\\infty} a_n (x - x_0)^n$$

**收敛半径** $R$：$\\frac{1}{R} = \\lim_{n\\to\\infty} \\left|\\frac{a_{n+1}}{a_n}\\right|$

| 区间 | 行为 |
|------|------|
| $|x - x_0| < R$ | 绝对收敛 |
| $|x - x_0| > R$ | 发散 |
| $|x - x_0| = R$ | 需单独判断 |

> 💡 Taylor 展开是数值计算和近似分析的重要工具，务必熟记 $e^x$, $\\sin x$, $\\cos x$, $\\ln(1+x)$ 的展开式。`
  },
  // ===== 线性代数 =====
  {
    id: uuidv4(), user_id: users[3].id, title: '线性代数 — 矩阵与行列式', category: '线性代数', tags: '矩阵,行列式,逆矩阵', file_type: 'markdown', view_count: 95,
    content: `# 矩阵与行列式

## 1. 矩阵基本运算

### 矩阵乘法

设 $A$ 为 $m \\times n$ 矩阵，$B$ 为 $n \\times p$ 矩阵，则 $C = AB$ 为 $m \\times p$ 矩阵：

$$c_{ij} = \\sum_{k=1}^{n} a_{ik} b_{kj}$$

⚠️ **注意**：矩阵乘法不满足交换律！$AB \\neq BA$（一般情况）

### 转置

$(AB)^T = B^T A^T$

## 2. 行列式

### 二阶行列式

$$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad - bc$$

### 三阶行列式（Sarrus 法则）

$$\\begin{vmatrix} a_1 & a_2 & a_3 \\\\ b_1 & b_2 & b_3 \\\\ c_1 & c_2 & c_3 \\end{vmatrix} = a_1b_2c_3 + a_2b_3c_1 + a_3b_1c_2 - a_3b_2c_1 - a_2b_1c_3 - a_1b_3c_2$$

### 行列式性质

- $|A^T| = |A|$
- $|AB| = |A| \\cdot |B|$
- $|kA| = k^n |A|$（$n$ 为阶数）
- 某行乘 $k$ 加到另一行，行列式不变

## 3. 逆矩阵

$$A^{-1} = \\frac{1}{|A|} A^*$$

其中 $A^*$ 为伴随矩阵。

\`\`\`python
import numpy as np

A = np.array([[1, 2], [3, 4]])
A_inv = np.linalg.inv(A)
print(A_inv)
# [[-2.   1. ]
#  [ 1.5 -0.5]]
print(np.allclose(A @ A_inv, np.eye(2)))  # True
\`\`\`

### 初等行变换求逆

$(A | I) \\xrightarrow{\\text{初等行变换}} (I | A^{-1})$

> 💡 矩阵可逆的充要条件：$|A| \\neq 0$（即 $A$ 为非奇异矩阵）。`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '线性代数 — 向量空间', category: '线性代数', tags: '向量空间,基,维度', file_type: 'markdown', view_count: 72,
    content: `# 向量空间

## 1. 向量的线性相关性

向量组 $\\alpha_1, \\alpha_2, \\ldots, \\alpha_m$ **线性相关**，当且仅当存在不全为零的数 $k_1, \\ldots, k_m$ 使得：

$$k_1\\alpha_1 + k_2\\alpha_2 + \\cdots + k_m\\alpha_m = 0$$

### 判定方法

- 构造矩阵 $A = [\\alpha_1, \\alpha_2, \\ldots, \\alpha_m]$
- 若 $\\text{rank}(A) < m$，则线性相关
- 若 $\\text{rank}(A) = m$，则线性无关

## 2. 基与维数

**基**是向量空间中极大线性无关组。

性质：
- 基中向量个数 = 向量空间的维数
- 空间中任意向量可由基唯一线性表示

### 常见向量空间

| 空间 | 维数 | 标准基 |
|------|------|--------|
| $\\mathbb{R}^n$ | $n$ | $e_1, e_2, \\ldots, e_n$ |
| $M_{m \\times n}$ | $mn$ | $E_{ij}$（$m \\times n$ 矩阵） |
| $P_n$（$\\leq n$ 次多项式） | $n+1$ | $1, x, x^2, \\ldots, x^n$ |

## 3. 子空间

$V$ 的子集 $W$ 是子空间，当且仅当：
1. $0 \\in W$
2. 对加法封闭：$u, v \\in W \\Rightarrow u+v \\in W$
3. 对数乘封闭：$u \\in W, k \\in \\mathbb{R} \\Rightarrow ku \\in W$

### 四个基本子空间

对于 $m \\times n$ 矩阵 $A$：

| 子空间 | 定义 | 维数 |
|--------|------|------|
| 列空间 $C(A)$ | $A$ 的列向量张成 | $r$（秩） |
| 行空间 $C(A^T)$ | $A$ 的行向量张成 | $r$ |
| 零空间 $N(A)$ | $Ax = 0$ 的解空间 | $n - r$ |
| 左零空间 $N(A^T)$ | $A^Ty = 0$ 的解空间 | $m - r$ |

> 💡 **秩-零化度定理**：$\\text{rank}(A) + \\text{nullity}(A) = n$（列数）`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '线性代数 — 特征值与特征向量', category: '线性代数', tags: '特征值,特征向量,对角化', file_type: 'markdown', view_count: 68,
    content: `# 特征值与特征向量

## 1. 定义

对于 $n$ 阶方阵 $A$，若存在非零向量 $v$ 和标量 $\\lambda$ 使得：

$$Av = \\lambda v$$

则 $\\lambda$ 是 $A$ 的**特征值**，$v$ 是对应的**特征向量**。

## 2. 求解方法

### 特征方程

$$|A - \\lambda I| = 0$$

展开得到关于 $\\lambda$ 的 $n$ 次方程。

**例**：$A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$

$$|A - \\lambda I| = (2-\\lambda)^2 - 1 = \\lambda^2 - 4\\lambda + 3 = (\\lambda-1)(\\lambda-3) = 0$$

特征值：$\\lambda_1 = 1, \\lambda_2 = 3$

## 3. 对角化

矩阵 $A$ 可对角化的条件：$A$ 有 $n$ 个线性无关的特征向量。

$$A = PDP^{-1}$$

其中 $P = [v_1, v_2, \\ldots, v_n]$，$D = \\text{diag}(\\lambda_1, \\lambda_2, \\ldots, \\lambda_n)$

### 应用：矩阵的幂

$$A^k = PD^kP^{-1}$$

\`\`\`python
import numpy as np

A = np.array([[2, 1], [1, 2]])
eigenvalues, P = np.linalg.eig(A)
print(f"特征值: {eigenvalues}")  # [3. 1.]
print(f"特征向量:\\n{P}")

# 对角化验证
D = np.diag(eigenvalues)
A_reconstructed = P @ D @ np.linalg.inv(P)
print(f"重建 A: \\n{A_reconstructed}")
\`\`\`

## 4. 实对称矩阵

实对称矩阵的特殊性质：
- 特征值都是实数
- 不同特征值对应的特征向量正交
- 一定可以正交对角化：$A = Q\\Lambda Q^T$（$Q$ 正交阵）

> 💡 特征值分解（EVD）是 PCA、SVD 等降维算法的数学基础。`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '线性代数 — 线性方程组', category: '线性代数', tags: '线性方程组,高斯消元,秩', file_type: 'markdown', view_count: 60,
    content: `# 线性方程组

## 1. 高斯消元法

将增广矩阵 $(A|b)$ 化为行阶梯形或行最简形。

### 行阶梯形要求

- 零行在最下方
- 每个首非零元（主元）在上一行主元的右边

### 行最简形（RREF）

在行阶梯形基础上：
- 每个主元为 1
- 主元所在列其他元素为 0

\`\`\`python
from sympy import Matrix

A = Matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
print(A.rref())  # 行最简形
\`\`\`

## 2. 解的判定

对于 $m$ 个方程 $n$ 个未知数的方程组 $Ax = b$：

| 条件 | 解的情况 |
|------|----------|
| $\\text{rank}(A) = \\text{rank}(A|b) = n$ | 唯一解 |
| $\\text{rank}(A) = \\text{rank}(A|b) < n$ | 无穷多解 |
| $\\text{rank}(A) < \\text{rank}(A|b)$ | 无解 |

## 3. 齐次方程组 $Ax = 0$

- 必有零解 $x = 0$
- 有非零解 $\\iff$ $\\text{rank}(A) < n$
- 解空间维数 = $n - \\text{rank}(A)$（自由变量个数）

## 4. 非齐次方程组 $Ax = b$

通解 = 特解 + 齐次通解

$$x = x_p + k_1\\xi_1 + k_2\\xi_2 + \\cdots + k_{n-r}\\xi_{n-r}$$

其中 $x_p$ 是一个特解，$\\xi_1, \\ldots, \\xi_{n-r}$ 是 $Ax=0$ 的基础解系。

> 💡 **Cramer 法则**：当 $|A| \\neq 0$ 时，$x_i = \\frac{|A_i|}{|A|}$，其中 $A_i$ 是用 $b$ 替换 $A$ 第 $i$ 列得到的矩阵。`
  },
  // ===== 编程 =====
  {
    id: uuidv4(), user_id: users[1].id, title: 'Python编程基础 — 数据类型与控制流', category: '编程', tags: 'Python,数据类型,控制流', file_type: 'markdown', view_count: 120,
    content: `# Python 数据类型与控制流

## 1. 基本数据类型

\`\`\`python
# 数值类型
x = 42          # int
y = 3.14        # float
z = 2 + 3j      # complex

# 字符串
s = "Hello, World!"
s2 = '单引号也可以'
s3 = """多行
字符串"""

# 布尔
flag = True

# NoneType
n = None
\`\`\`

### 类型转换

\`\`\`python
int("42")       # 42
float("3.14")   # 3.14
str(42)         # "42"
bool(0)         # False
bool("")        # False
bool([])        # False
\`\`\`

## 2. 数据结构

### 列表（List）— 有序可变

\`\`\`python
fruits = ["apple", "banana", "cherry"]
fruits.append("date")
fruits[1:3]        # ["banana", "cherry"]
len(fruits)         # 4
[1, 2] + [3, 4]    # [1, 2, 3, 4]
\`\`\`

### 字典（Dict）— 键值对

\`\`\`python
student = {
    "name": "Alice",
    "age": 20,
    "grades": [85, 92, 78]
}
student["name"]           # "Alice"
student.get("email", "")  # 默认值
\`\`\`

### 元组（Tuple）— 有序不可变

\`\`\`python
point = (3, 4)
x, y = point  # 解包
\`\`\`

### 集合（Set）— 无序不重复

\`\`\`python
a = {1, 2, 3}
b = {3, 4, 5}
a & b    # {3}  交集
a | b    # {1, 2, 3, 4, 5}  并集
a - b    # {1, 2}  差集
\`\`\`

## 3. 控制流

### 条件语句

\`\`\`python
score = 85
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
elif score >= 70:
    grade = "C"
else:
    grade = "F"
\`\`\`

### 循环

\`\`\`python
# for 循环
for i in range(5):
    print(i)  # 0, 1, 2, 3, 4

# 列表推导式
squares = [x**2 for x in range(10)]
even_squares = [x**2 for x in range(10) if x % 2 == 0]

# while 循环
n = 10
while n > 0:
    n -= 1
\`\`\`

### 函数

\`\`\`python
def fibonacci(n: int) -> list[int]:
    """生成斐波那契数列"""
    if n <= 0:
        return []
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[-1] + fib[-2])
    return fib[:n]

print(fibonacci(10))
# [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
\`\`\`

> 💡 列表推导式是 Python 的精髓，善用可以让代码更简洁优雅。`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: 'Python面向对象编程', category: '编程', tags: 'Python,OOP,类', file_type: 'markdown', view_count: 85,
    content: `# Python 面向对象编程

## 1. 类与对象

\`\`\`python
class Dog:
    # 类变量（所有实例共享）
    species = "Canis familiaris"

    def __init__(self, name: str, age: int):
        # 实例变量
        self.name = name
        self.age = age

    def bark(self) -> str:
        return f"{self.name} says: Woof!"

    def __str__(self) -> str:
        return f"Dog({self.name}, {self.age}岁)"

# 使用
my_dog = Dog("Buddy", 3)
print(my_dog.bark())    # Buddy says: Woof!
print(my_dog)           # Dog(Buddy, 3岁)
\`\`\`

## 2. 继承

\`\`\`python
class Animal:
    def __init__(self, name: str):
        self.name = name

    def speak(self) -> str:
        raise NotImplementedError

class Cat(Animal):
    def __init__(self, name: str, indoor: bool = True):
        super().__init__(name)
        self.indoor = indoor

    def speak(self) -> str:
        return f"{self.name} says: Meow!"

class Dog(Animal):
    def speak(self) -> str:
        return f"{self.name} says: Woof!"

# 多态
animals = [Cat("Kitty"), Dog("Buddy")]
for animal in animals:
    print(animal.speak())
\`\`\`

## 3. 封装

\`\`\`python
class BankAccount:
    def __init__(self, balance: float = 0):
        self.__balance = balance  # 私有属性

    @property
    def balance(self) -> float:
        return self.__balance

    def deposit(self, amount: float):
        if amount <= 0:
            raise ValueError("存款金额必须为正数")
        self.__balance += amount

    def withdraw(self, amount: float):
        if amount > self.__balance:
            raise ValueError("余额不足")
        self.__balance -= amount
\`\`\`

## 4. 魔术方法

| 方法 | 触发条件 | 示例 |
|------|----------|------|
| \`__init__\` | 创建实例 | \`MyClass()\` |
| \`__str__\` | \`str(obj)\` | 用户友好的字符串 |
| \`__repr__\` | \`repr(obj)\` | 开发者友好的字符串 |
| \`__len__\` | \`len(obj)\` | 返回长度 |
| \`__eq__\` | \`obj1 == obj2\` | 相等比较 |
| \`__add__\` | \`obj1 + obj2\` | 加法运算 |

\`\`\`python
class Vector:
    def __init__(self, x: float, y: float):
        self.x, self.y = x, y

    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)

    def __abs__(self):
        return (self.x**2 + self.y**2) ** 0.5

    def __repr__(self):
        return f"Vector({self.x}, {self.y})"

v1 = Vector(3, 4)
v2 = Vector(1, 2)
print(v1 + v2)   # Vector(4, 6)
print(abs(v1))    # 5.0
\`\`\`

> 💡 Python 的 OOP 是"鸭子类型"哲学：如果它走路像鸭子、叫声像鸭子，那它就是鸭子。`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: '数据结构 — 链表与树', category: '编程', tags: '链表,二叉树,BST', file_type: 'markdown', view_count: 78,
    content: `# 链表与树

## 1. 链表（Linked List）

### 单链表

\`\`\`python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# 创建链表: 1 -> 2 -> 3
head = ListNode(1)
head.next = ListNode(2)
head.next.next = ListNode(3)

# 遍历
def print_list(head):
    current = head
    while current:
        print(current.val, end=" -> ")
        current = current.next
    print("None")

# 反转链表（经典面试题）
def reverse_list(head: ListNode) -> ListNode:
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev
\`\`\`

### 时间复杂度

| 操作 | 数组 | 链表 |
|------|------|------|
| 访问 | O(1) | O(n) |
| 插入（头部） | O(n) | O(1) |
| 插入（中间） | O(n) | O(n) |
| 删除 | O(n) | O(1) |

## 2. 二叉树

\`\`\`python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
\`\`\`

### 三种遍历

\`\`\`python
def preorder(root):    # 前序: 根-左-右
    if not root: return []
    return [root.val] + preorder(root.left) + preorder(root.right)

def inorder(root):     # 中序: 左-根-右
    if not root: return []
    return inorder(root.left) + [root.val] + inorder(root.right)

def postorder(root):   # 后序: 左-右-根
    if not root: return []
    return postorder(root.left) + postorder(root.right) + [root.val]

from collections import deque
def level_order(root):  # 层序遍历 (BFS)
    if not root: return []
    result, queue = [], deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left: queue.append(node.left)
            if node.right: queue.append(node.right)
        result.append(level)
    return result
\`\`\`

## 3. 二叉搜索树 (BST)

性质：左子树所有值 < 根 < 右子树所有值

\`\`\`python
def search_bst(root, val):
    if not root or root.val == val:
        return root
    if val < root.val:
        return search_bst(root.left, val)
    return search_bst(root.right, val)

def insert_bst(root, val):
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert_bst(root.left, val)
    else:
        root.right = insert_bst(root.right, val)
    return root
\`\`\`

| 操作 | 平均 | 最坏（退化为链表） |
|------|------|------|
| 查找 | O(log n) | O(n) |
| 插入 | O(log n) | O(n) |
| 删除 | O(log n) | O(n) |

> 💡 为避免 BST 退化，可使用自平衡树（AVL树、红黑树）。`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: '数据结构 — 排序与搜索算法', category: '编程', tags: '排序,二分查找,复杂度', file_type: 'markdown', view_count: 82,
    content: `# 排序与搜索算法

## 1. 排序算法对比

| 算法 | 平均 | 最坏 | 最好 | 空间 | 稳定性 |
|------|------|------|------|------|--------|
| 冒泡排序 | O(n²) | O(n²) | O(n) | O(1) | 稳定 |
| 选择排序 | O(n²) | O(n²) | O(n²) | O(1) | 不稳定 |
| 插入排序 | O(n²) | O(n²) | O(n) | O(1) | 稳定 |
| 归并排序 | O(n log n) | O(n log n) | O(n log n) | O(n) | 稳定 |
| 快速排序 | O(n log n) | O(n²) | O(n log n) | O(log n) | 不稳定 |
| 堆排序 | O(n log n) | O(n log n) | O(n log n) | O(1) | 不稳定 |

## 2. 快速排序

\`\`\`python
def quicksort(arr: list) -> list:
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)

# 原地快排
def quicksort_inplace(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)
        quicksort_inplace(arr, low, pi - 1)
        quicksort_inplace(arr, pi + 1, high)

def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i+1], arr[high] = arr[high], arr[i+1]
    return i + 1
\`\`\`

## 3. 归并排序

\`\`\`python
def merge_sort(arr: list) -> list:
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

def merge(left, right):
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i]); i += 1
        else:
            result.append(right[j]); j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result
\`\`\`

## 4. 二分查找

\`\`\`python
def binary_search(arr: list, target: int) -> int:
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1  # 未找到
\`\`\`

**时间复杂度**：O(log n)
**前提**：数组必须有序

> 💡 面试中最常考的排序：快排（partition思想）、归并（分治思想）、堆排（优先队列）。`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: 'JavaScript ES6+ 核心特性', category: '编程', tags: 'JavaScript,ES6,异步', file_type: 'markdown', view_count: 90,
    content: `# JavaScript ES6+ 核心特性

## 1. 变量声明

\`\`\`javascript
// const: 不可重新赋值（推荐默认使用）
const API_URL = 'https://api.example.com';

// let: 可重新赋值，块级作用域
let count = 0;
count = 1;

// var: 函数作用域（避免使用）
\`\`\`

## 2. 解构赋值

\`\`\`javascript
// 数组解构
const [a, b, ...rest] = [1, 2, 3, 4, 5];
// a=1, b=2, rest=[3,4,5]

// 对象解构
const { name, age, hobby = 'coding' } = { name: 'Alice', age: 25 };

// 函数参数解构
function greet({ name, greeting = 'Hello' }) {
  return \`\${greeting}, \${name}!\`;
}
\`\`\`

## 3. 箭头函数

\`\`\`javascript
// 基本语法
const add = (a, b) => a + b;

// 多行语句
const getUser = async (id) => {
  const res = await fetch(\`/api/users/\${id}\`);
  return res.json();
};

// 注意：箭头函数没有自己的 this
\`\`\`

## 4. 模板字符串

\`\`\`javascript
const name = 'World';
const greeting = \`Hello, \${name}!
  This is a multi-line string.
  2 + 3 = \${2 + 3}\`;
\`\`\`

## 5. Promise 与 async/await

\`\`\`javascript
// Promise
const fetchData = () => new Promise((resolve, reject) => {
  setTimeout(() => resolve('data'), 1000);
});

// async/await（推荐）
async function loadData() {
  try {
    const data = await fetchData();
    console.log(data);
  } catch (error) {
    console.error('Failed:', error);
  }
}

// 并发请求
async function loadAll() {
  const [users, posts] = await Promise.all([
    fetch('/api/users').then(r => r.json()),
    fetch('/api/posts').then(r => r.json()),
  ]);
  return { users, posts };
}
\`\`\`

## 6. 模块系统

\`\`\`javascript
// math.js - 命名导出
export const add = (a, b) => a + b;
export const multiply = (a, b) => a * b;

// 默认导出
export default class Calculator { ... }

// app.js - 导入
import Calculator, { add, multiply } from './math.js';
import * as math from './math.js';
\`\`\`

## 7. 常用数组方法

\`\`\`javascript
const nums = [1, 2, 3, 4, 5];

// map: 映射
nums.map(x => x * 2);        // [2, 4, 6, 8, 10]

// filter: 过滤
nums.filter(x => x > 3);     // [4, 5]

// reduce: 归约
nums.reduce((acc, x) => acc + x, 0);  // 15

// find: 查找
nums.find(x => x > 3);       // 4

// some / every
nums.some(x => x > 4);       // true
nums.every(x => x > 0);      // true
\`\`\`

> 💡 现代 JavaScript 开发中，优先使用 const > let，避免 var；优先使用 async/await 而非 .then() 链。`
  },
  {
    id: uuidv4(), user_id: users[1].id, title: 'Git版本控制入门', category: '编程', tags: 'Git,版本控制,分支', file_type: 'markdown', view_count: 65,
    content: `# Git 版本控制入门

## 1. 基本概念

- **工作区（Working Directory）**：当前编辑的文件
- **暂存区（Staging Area）**：准备提交的变更
- **本地仓库（Local Repo）**：提交历史
- **远程仓库（Remote Repo）**：如 GitHub

## 2. 常用命令

### 初始化与配置

\`\`\`bash
git init                      # 初始化仓库
git clone <url>               # 克隆远程仓库
git config user.name "Name"   # 设置用户名
git config user.email "Email" # 设置邮箱
\`\`\`

### 日常操作

\`\`\`bash
git status                    # 查看状态
git add .                     # 暂存所有变更
git add <file>                # 暂存指定文件
git commit -m "message"       # 提交
git push origin main          # 推送到远程
git pull origin main          # 拉取远程更新
\`\`\`

### 分支管理

\`\`\`bash
git branch                    # 查看分支
git branch feature-login      # 创建分支
git checkout feature-login    # 切换分支
git checkout -b feature-login # 创建并切换
git merge feature-login       # 合并到当前分支
git branch -d feature-login   # 删除分支
\`\`\`

### 查看历史

\`\`\`bash
git log --oneline             # 简洁日志
git log --graph --oneline     # 图形化日志
git diff                      # 查看未暂存的变更
git diff --staged             # 查看已暂存的变更
\`\`\`

## 3. Git 工作流

\`\`\`
main ─────────────────────────●─●─● (发布版本)
                              │
develop ───────────●─●─●─●──●┘ (开发主线)
                   │       │
feature-login ──●─●┘       │
                              │
feature-api ────────●─●─●───┘
\`\`\`

### 分支命名规范

| 前缀 | 用途 | 示例 |
|------|------|------|
| feature/ | 新功能 | feature/user-login |
| fix/ | Bug修复 | fix/header-overflow |
| hotfix/ | 紧急修复 | hotfix/security-patch |
| release/ | 发布准备 | release/v1.2.0 |

## 4. 常见问题处理

### 撤销未暂存的修改
\`\`\`bash
git checkout -- <file>
\`\`\`

### 撤销已暂存的文件
\`\`\`bash
git reset HEAD <file>
\`\`\`

### 修改最后一次提交
\`\`\`bash
git commit --amend -m "new message"
\`\`\`

### 暂存工作区
\`\`\`bash
git stash             # 暂存
git stash pop         # 恢复
git stash list        # 查看列表
\`\`\`

> 💡 黄金法则：提交前先 \`git status\` 和 \`git diff\`，确认变更内容后再提交。`
  },
];

const insertNote = db.prepare(`INSERT INTO notes (id, user_id, title, content, category, tags, file_type, view_count, is_public, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now', ?))`);
const noteOffsets = ['-30 days', '-25 days', '-20 days', '-18 days', '-15 days', '-12 days', '-10 days', '-7 days', '-5 days', '-3 days'];
for (let i = 0; i < notes.length; i++) {
  const n = notes[i];
  insertNote.run(n.id, n.user_id, n.title, n.content, n.category, n.tags, n.file_type, n.view_count, noteOffsets[i] || '-1 day');
}
console.log(`✓ 创建了 ${notes.length} 篇笔记`);

// ========== 创建评论 ==========
const commentData = [
  // Python算法笔记的评论
  { note_id: notes[0].id, user_id: users[2].id, content: '写得很详细！快速排序的实现很清晰，建议可以补充一下堆排序的内容。', like_count: 5 },
  { note_id: notes[0].id, user_id: users[3].id, content: '两数之和那道题我之前一直用暴力解法，看了你的哈希表解法豁然开朗！', like_count: 3 },
  { note_id: notes[0].id, user_id: users[5].id, content: '请问有链表相关的专题笔记吗？感觉链表题总是写不好。', like_count: 2 },
  // 深度学习笔记的评论
  { note_id: notes[1].id, user_id: users[1].id, content: '激活函数那个表格总结得很好，一目了然！', like_count: 8 },
  { note_id: notes[1].id, user_id: users[5].id, content: '反向传播的公式推导能再详细一些吗？我理解起来有点困难。', like_count: 4 },
  // React Hooks笔记的评论
  { note_id: notes[2].id, user_id: users[1].id, content: '自定义 Hook 那个 useLocalStorage 的例子太实用了，已经用到项目里了！', like_count: 12 },
  { note_id: notes[2].id, user_id: users[4].id, content: 'useEffect 的清理函数之前一直不太理解，看完这篇终于搞懂了。', like_count: 6 },
  { note_id: notes[2].id, user_id: users[5].id, content: '请问 useReducer 和 Redux 的区别是什么？什么时候该用哪个？', like_count: 3 },
  // 考研英语词汇的评论
  { note_id: notes[3].id, user_id: users[1].id, content: '词根词缀记忆法真的很有效！已经开始按这个方法背单词了。', like_count: 4 },
  // Docker笔记的评论
  { note_id: notes[4].id, user_id: users[3].id, content: 'Docker Compose 那个配置文件可以直接用于生产环境吗？', like_count: 5 },
  { note_id: notes[4].id, user_id: users[1].id, content: '多阶段构建能详细讲讲吗？我的镜像体积一直很大。', like_count: 7 },
  // TypeScript高级类型的评论
  { note_id: notes[6].id, user_id: users[4].id, content: '条件类型和 infer 配合使用太强大了，之前一直不知道可以这样提取类型。', like_count: 9 },
  { note_id: notes[6].id, user_id: users[1].id, content: '模板字面量类型在定义路由类型时特别好用！', like_count: 4 },
  // Transformer笔记的评论
  { note_id: notes[7].id, user_id: users[1].id, content: '终于有人把 Transformer 讲清楚了，多头注意力机制的代码实现非常清晰！', like_count: 15 },
  { note_id: notes[7].id, user_id: users[5].id, content: '请问 BERT 和 GPT 在注意力机制上有什么具体区别？', like_count: 6 },
];

const insertComment = db.prepare(`INSERT INTO comments (id, note_id, user_id, content, like_count, created_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))`);
const commentReplies: { parent_id: string; note_id: string; user_id: string; content: string; like_count: number; offset: string }[] = [];
const createdComments: string[] = [];

for (let i = 0; i < commentData.length; i++) {
  const c = commentData[i];
  const commentId = uuidv4();
  createdComments.push(commentId);
  insertComment.run(commentId, c.note_id, c.user_id, c.content, c.like_count, `-${15 - i} hours`);
}

// 添加一些回复
commentReplies.push(
  { parent_id: createdComments[0], note_id: notes[0].id, user_id: users[1].id, content: '好的，后面会补充堆排序和希尔排序的内容！', like_count: 2, offset: '-14 hours' },
  { parent_id: createdComments[2], note_id: notes[0].id, user_id: users[1].id, content: '有的，链表专题正在整理中，下周会发布。', like_count: 1, offset: '-13 hours' },
  { parent_id: createdComments[5], note_id: notes[2].id, user_id: users[3].id, content: '谢谢支持！后面还会分享更多自定义 Hook 的实战案例。', like_count: 3, offset: '-11 hours' },
  { parent_id: createdComments[7], note_id: notes[2].id, user_id: users[3].id, content: '简单来说，useReducer 适合组件内部的复杂状态管理，Redux 适合跨组件的全局状态管理。', like_count: 8, offset: '-10 hours' },
  { parent_id: createdComments[9], note_id: notes[4].id, user_id: users[5].id, content: '建议在生产环境增加健康检查和重启策略，还要注意数据持久化。', like_count: 2, offset: '-8 hours' },
  { parent_id: createdComments[13], note_id: notes[7].id, user_id: users[2].id, content: 'BERT 使用双向注意力，可以看到上下文信息；GPT 使用因果注意力，只能看到前面的内容。这导致 BERT 更适合理解任务，GPT 更适合生成任务。', like_count: 12, offset: '-6 hours' },
);

for (const r of commentReplies) {
  insertComment.run(uuidv4(), r.note_id, r.user_id, r.content, r.like_count, r.offset);
}

console.log(`✓ 创建了 ${commentData.length + commentReplies.length} 条评论`);

// ========== 创建论坛帖子 ==========
const forumPosts = [
  {
    id: uuidv4(), user_id: users[1].id, title: '【讨论】2026年最值得学习的编程语言是什么？',
    category: '学习交流', tags: '["编程语言","趋势","讨论"]', view_count: 567, reply_count: 12, is_pinned: 1,
    content: `大家好！最近在考虑学一门新的编程语言，想听听大家的建议。

目前我会 Python 和 JavaScript，主要做 Web 开发和数据分析。在考虑以下选项：

1. **Rust** - 系统编程，性能优秀，但学习曲线陡峭
2. **Go** - 云原生开发，简洁高效，适合后端和 DevOps
3. **Kotlin** - Android 开发首选，也可以做后端
4. **TypeScript** - 严格来说不算新语言，但类型系统值得深入学习

大家觉得哪个更有前景？或者有其他推荐？`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '分享：我整理的前端面试题集（持续更新）',
    category: '资源共享', tags: '["面试","前端","资源"]', view_count: 892, reply_count: 8, is_pinned: 1,
    content: `经过三个月的面试准备，我整理了一套前端面试题集，涵盖以下内容：

## 基础篇
- HTML/CSS 核心知识点
- JavaScript 基础与进阶
- ES6+ 新特性

## 框架篇
- React 生命周期与 Hooks
- Vue 3 Composition API
- 状态管理方案对比

## 工程化篇
- Webpack/Vite 构建优化
- CI/CD 流程
- 性能优化方案

## 算法篇
- 常见数据结构
- 排序与搜索算法
- 动态规划入门

资料链接会在后续更新中陆续放出，欢迎大家收藏关注！`
  },
  {
    id: uuidv4(), user_id: users[5].id, title: '求助：Docker 容器内无法访问外部网络',
    category: '问题求助', tags: '["Docker","网络","求助"]', view_count: 234, reply_count: 6,
    content: `## 问题描述

在 Windows 上使用 Docker Desktop，容器内无法访问外部网络。

\`\`\`bash
$ docker run --rm alpine ping -c 3 google.com
ping: bad address 'google.com'
\`\`\`

## 已尝试的解决方案

1. 检查 Docker Desktop 的网络设置
2. 重启 Docker 服务
3. 清除 Docker 缓存：\`docker system prune\`
4. 检查 hosts 文件配置

## 环境信息

- Windows 11
- Docker Desktop 4.x
- WSL 2 后端

有人遇到过类似的问题吗？求帮助！`
  },
  {
    id: uuidv4(), user_id: users[2].id, title: '经验分享：如何高效阅读论文',
    category: '经验分享', tags: '["论文","科研","方法论"]', view_count: 345, reply_count: 5,
    content: `作为一个研究生，我总结了一套高效的论文阅读方法，分享给大家。

## 三遍阅读法

### 第一遍：快速浏览（5-10分钟）
- 阅读标题、摘要、结论
- 浏览章节标题和图表
- 判断论文是否值得精读

### 第二遍：重点理解（30-60分钟）
- 理解核心论点和方法
- 分析图表和数据
- 标记不理解的部分

### 第三遍：深入研读（数小时）
- 尝试复现实验
- 批判性思考优缺点
- 做好笔记和批注

## 笔记模板

| 项目 | 内容 |
|------|------|
| 论文标题 | |
| 作者/机构 | |
| 核心问题 | |
| 解决方案 | |
| 关键创新点 | |
| 实验结果 | |
| 个人评价 | |

坚持使用这套方法，阅读效率提升了至少两倍！`
  },
  {
    id: uuidv4(), user_id: users[4].id, title: '考研政治怎么复习？求经验！',
    category: '问题求助', tags: '["考研","政治","求助"]', view_count: 189, reply_count: 4,
    content: `大家好，我是一名准备考研的学生，英语和专业课复习得差不多了，但是政治还没开始。

想问一下有经验的学长学姐：

1. 政治什么时候开始复习比较好？
2. 推荐哪些老师和教材？
3. 选择题和大题分别怎么准备？
4. 有没有什么高效的复习方法？

目前是七月份，还有五个月时间，来得及吗？`
  },
  {
    id: uuidv4(), user_id: users[3].id, title: '技术讨论：微前端架构方案对比',
    category: '技术讨论', tags: '["微前端","架构","技术"]', view_count: 278, reply_count: 7,
    content: `最近在做微前端技术选型，对比了几种主流方案，分享一下调研结果。

## 方案对比

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|---------|
| Module Federation | 原生支持，共享依赖 | 需要 Webpack 5 | 同技术栈项目 |
| qiankun | 成熟稳定，接入简单 | 性能一般，沙箱有坑 | 中小型项目 |
| micro-app | 轻量级，接入简单 | 生态较小 | 快速接入 |
| single-spa | 灵活，无框架限制 | 配置复杂 | 大型复杂项目 |
| iframe | 完全隔离 | 体验差，通信困难 | 最后选择 |

## 我们的需求

- 5 个子应用，技术栈混合（React + Vue）
- 需要统一登录和权限管理
- 子应用需要独立部署
- 用户体验要求高

大家有什么建议？有实际落地经验的欢迎分享！`
  },
];

const insertForumPost = db.prepare(`INSERT INTO forum_posts (id, user_id, title, content, category, tags, view_count, reply_count, is_pinned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`);
const postOffsets = ['-14 days', '-10 days', '-7 days', '-5 days', '-3 days', '-1 day'];
for (let i = 0; i < forumPosts.length; i++) {
  const p = forumPosts[i];
  insertForumPost.run(p.id, p.user_id, p.title, p.content, p.category, p.tags, p.view_count, p.reply_count, p.is_pinned || 0, postOffsets[i] || '-1 day');
}
console.log(`✓ 创建了 ${forumPosts.length} 个论坛帖子`);

// ========== 创建论坛回复 ==========
const forumReplies = [
  // 编程语言讨论的回复
  { post_id: forumPosts[0].id, user_id: users[3].id, content: '推荐 TypeScript！现在前端已经是必备技能了，而且后端（Deno、Node）也能用。类型系统能大大提升代码质量。', like_count: 8 },
  { post_id: forumPosts[0].id, user_id: users[5].id, content: '强烈推荐 Go！学习曲线平缓，编译速度快，部署简单，特别适合云原生和微服务开发。', like_count: 6 },
  { post_id: forumPosts[0].id, user_id: users[2].id, content: '做数据分析的话，可以考虑 Julia。它结合了 Python 的易用性和 C 的性能，特别适合科学计算。', like_count: 4 },
  { post_id: forumPosts[0].id, user_id: users[4].id, content: '我觉得 Rust 很有前景，但确实需要投入较多时间学习。不过一旦掌握了，对理解底层原理帮助很大。', like_count: 5 },
  // 面试题集的回复
  { post_id: forumPosts[1].id, user_id: users[1].id, content: '太棒了！正好在准备面试，期待算法篇的更新！', like_count: 12 },
  { post_id: forumPosts[1].id, user_id: users[2].id, content: '能不能加上 Vue 3 和 React 的对比？现在很多公司面试都会问到。', like_count: 5 },
  { post_id: forumPosts[1].id, user_id: users[5].id, content: '收藏了！请问有 Node.js 后端相关的面试题吗？', like_count: 3 },
  // Docker 求助的回复
  { post_id: forumPosts[2].id, user_id: users[3].id, content: '试试在 Docker Desktop 设置里重置 DNS 配置。Settings > Docker Engine，添加 `"dns": ["8.8.8.8"]`。', like_count: 7 },
  { post_id: forumPosts[2].id, user_id: users[1].id, content: '我也遇到过这个问题，最后发现是 VPN 导致的。关闭 VPN 后重启 Docker 就好了。', like_count: 4 },
  { post_id: forumPosts[2].id, user_id: users[5].id, content: '感谢各位！重置 DNS 后问题解决了，应该是之前改过网络配置导致的。', like_count: 2 },
  // 论文阅读的回复
  { post_id: forumPosts[3].id, user_id: users[1].id, content: '三遍阅读法很实用！我之前都是从头到尾读，效率很低。', like_count: 9 },
  { post_id: forumPosts[3].id, user_id: users[4].id, content: '笔记模板很好，可以再加一个"相关论文"字段，方便后续扩展阅读。', like_count: 3 },
  // 考研政治的回复
  { post_id: forumPosts[4].id, user_id: users[3].id, content: '五个月完全来得及！建议 7-8 月看基础课，9-10 月刷选择题，11-12 月背大题。推荐肖秀荣的全套资料。', like_count: 15 },
  { post_id: forumPosts[4].id, user_id: users[2].id, content: '政治不需要太早开始，但选择题要多刷。推荐用小程序刷题，利用碎片时间。', like_count: 8 },
  { post_id: forumPosts[4].id, user_id: users[5].id, content: '最后两个月一定要背肖四肖八，命中率很高！', like_count: 10 },
  // 微前端讨论的回复
  { post_id: forumPosts[5].id, user_id: users[1].id, content: '我们团队用的 qiankun，整体还行，但沙箱对一些第三方库有兼容性问题。建议做充分的技术验证。', like_count: 6 },
  { post_id: forumPosts[5].id, user_id: users[5].id, content: '推荐试试 micro-app，接入成本很低，而且性能比 qiankun 好不少。', like_count: 5 },
];

const insertForumReply = db.prepare(`INSERT INTO forum_replies (id, post_id, user_id, content, like_count, created_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))`);
for (let i = 0; i < forumReplies.length; i++) {
  const r = forumReplies[i];
  insertForumReply.run(uuidv4(), r.post_id, r.user_id, r.content, r.like_count, `-${48 - i * 2} hours`);
}
console.log(`✓ 创建了 ${forumReplies.length} 条论坛回复`);

console.log('\n✅ 种子数据注入完成！');
console.log('\n📋 测试账号信息：');
console.log('┌─────────────────────────────────────────────────┐');
console.log('│  用户名          邮箱                    角色    │');
console.log('├─────────────────────────────────────────────────┤');
console.log('│  admin           admin@learn.com         管理员  │');
console.log('│  代码手艺人      coder@learn.com         普通用户│');
console.log('│  AI探索者        aiexplorer@learn.com    普通用户│');
console.log('│  前端小匠        frontend@learn.com      普通用户│');
console.log('│  英语加油站      english@learn.com       普通用户│');
console.log('│  云原生少年      cloudnative@learn.com   普通用户│');
console.log('└─────────────────────────────────────────────────┘');
console.log('  所有用户密码: 123456\n');
