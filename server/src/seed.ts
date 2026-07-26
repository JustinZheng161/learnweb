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
