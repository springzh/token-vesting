# Token Vesting Contract

一个功能完整的ERC20代币归属(vesting)智能合约，支持多受益人、多样化的归属计划，包含cliff期间和线性释放机制。

## 📋 项目概述

Token Vesting Contract 是一个基于以太坊的智能合约系统，专为项目方管理代币分配而设计。它支持为不同的利益相关者（团队成员、投资者、顾问等）创建个性化的代币归属计划，确保代币按预定时间表逐步释放。

## ✨ 主要特性

### 🔐 核心功能
- **多受益人支持**: 为任意数量的受益人创建独立的归属计划
- **灵活的归属参数**: 
  - 自定义开始时间
  - 可配置的cliff（锁定期）
  - 线性归属期间
  - 可撤销/不可撤销选项
- **安全机制**: 
  - ReentrancyGuard 防重入攻击
  - Ownable 权限控制
  - 完整的参数验证

### 📊 管理功能
- **归属状态查询**: 实时查看已归属、可释放、已释放的代币数量
- **批量操作支持**: 通过部署脚本批量创建归属计划
- **紧急提取**: 合约所有者紧急情况下的代币提取功能

### 🚀 自动化支持
- **自动释放机制**: 任何人都可以为受益人触发代币释放
- **定时任务支持**: 提供自动化脚本模板用于定期释放

## 📁 项目结构

```
token-vesting/
├── TokenVesting.sol          # 主要的归属智能合约
├── vesting_deployment.js     # 部署和管理脚本
└── README.md                # 项目说明文档
```

## 🛠️ 技术栈

- **Solidity**: ^0.8.19
- **OpenZeppelin**: 安全的智能合约库
- **ethers.js**: 以太坊交互库
- **Node.js**: 部署脚本运行环境

## 📋 前置要求

- Node.js >= 14.0.0
- npm 或 yarn
- 以太坊钱包 (MetaMask 等)
- 足够的ETH用于gas费用

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install ethers @openzeppelin/contracts
```

### 2. 部署合约

1. **部署ERC20代币合约** (如果还没有)
2. **部署归属合约**:

```javascript
const { VestingManager } = require('./vesting_deployment.js');

// 初始化provider和signer
const provider = new ethers.providers.JsonRpcProvider("YOUR_RPC_URL");
const signer = new ethers.Wallet("YOUR_PRIVATE_KEY", provider);

// 部署归属合约
const tokenAddress = "YOUR_TOKEN_CONTRACT_ADDRESS";
const vestingContract = await VestingManager.deploy(signer, tokenAddress);
```

### 3. 创建归属计划

```javascript
const vestingManager = new VestingManager(
    provider,
    vestingContract.address,
    tokenAddress
);

// 为团队成员创建归属计划
await vestingContract.createVestingSchedule(
    "0xBeneficiaryAddress",
    ethers.utils.parseEther("1000000"), // 100万代币
    Math.floor(Date.now() / 1000),      // 当前时间开始
    12 * 30 * 24 * 60 * 60,            // 12个月cliff期
    48 * 30 * 24 * 60 * 60,            // 48个月总归属期
    false                               // 不可撤销
);
```

## 📖 详细使用说明

### 归属计划类型示例

#### 1. 团队成员归属 (推荐配置)
- **Cliff期**: 12个月
- **总归属期**: 48个月
- **可撤销**: 否
- **释放方式**: cliff后线性释放

#### 2. 投资者归属 (推荐配置)
- **Cliff期**: 6个月
- **总归属期**: 36-48个月
- **可撤销**: 是 (争议情况下)
- **释放方式**: cliff后线性释放

#### 3. 顾问归属 (推荐配置)
- **Cliff期**: 3个月
- **总归属期**: 24个月
- **可撤销**: 是
- **释放方式**: cliff后线性释放

### 关键函数说明

#### 创建归属计划
```solidity
function createVestingSchedule(
    address beneficiary,      // 受益人地址
    uint256 totalAmount,      // 总代币数量
    uint256 startTime,        // 开始时间戳
    uint256 cliffDuration,    // Cliff期间(秒)
    uint256 vestingDuration,  // 总归属期间(秒)
    bool revocable           // 是否可撤销
) external onlyOwner
```

#### 释放代币
```solidity
// 受益人自行释放
function release() external

// 为他人释放 (任何人都可以调用)
function release(address beneficiary) external
```

#### 查询归属状态
```solidity
function getVestingSchedule(address beneficiary) 
    external view returns (
        uint256 totalAmount,    // 总数量
        uint256 startTime,      // 开始时间
        uint256 cliffDuration,  // Cliff期间
        uint256 vestingDuration,// 归属期间
        uint256 released,       // 已释放数量
        uint256 releasable,     // 可释放数量
        uint256 vested,         // 已归属数量
        bool revocable,         // 是否可撤销
        bool revoked           // 是否已撤销
    )
```

## 🔧 管理脚本使用

### 批量设置归属计划

```javascript
const { VestingManager, VESTING_CONFIG } = require('./vesting_deployment.js');

// 初始化管理器
const vestingManager = new VestingManager(provider, contractAddress, tokenAddress);

// 批量创建归属计划
await vestingManager.setupVestingSchedules(signer);
```

### 查看归属摘要

```javascript
// 获取所有受益人的归属状态
const summary = await vestingManager.getVestingSummary();
console.table(summary);
```

### 自动化代币释放

```javascript
// 设置定时任务 (例如每月执行)
const { automatedMonthlyRelease } = require('./vesting_deployment.js');

// 在cron job中调用
automatedMonthlyRelease();
```

## 🔒 安全考虑

### 智能合约安全
- ✅ **重入攻击防护**: 使用 ReentrancyGuard
- ✅ **权限控制**: 使用 Ownable 模式
- ✅ **参数验证**: 完整的输入验证
- ✅ **溢出保护**: Solidity 0.8+ 内置溢出检查

### 最佳实践
1. **合约部署前充分测试**: 在测试网络上验证所有功能
2. **代码审计**: 建议进行第三方安全审计
3. **权限管理**: 使用多签钱包作为合约owner
4. **监控机制**: 设置事件监听和警报系统

## 📅 时间计算

### 常用时间单位转换
```javascript
const SECONDS_PER_MONTH = 30 * 24 * 60 * 60;  // 2,592,000秒
const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;  // 31,536,000秒

// 示例: 计算不同期间的秒数
const cliffPeriods = {
    "3个月": 3 * SECONDS_PER_MONTH,
    "6个月": 6 * SECONDS_PER_MONTH,
    "12个月": 12 * SECONDS_PER_MONTH
};
```

## 🎯 典型使用场景

### 1. 初创项目代币分配
```javascript
// 团队 (30%): 4年归属，1年cliff
// 投资者 (25%): 3年归属，6个月cliff  
// 顾问 (5%): 2年归属，3个月cliff
// 社区激励 (40%): 分批释放
```

### 2. DeFi协议代币经济
```javascript
// 核心团队: 长期激励，防止早期抛售
// 流动性挖矿: 逐步释放，维持流动性
// DAO金库: 社区治理控制
```

### 3. NFT项目收益分享
```javascript
// 创作者: 持续收益分成
// 早期支持者: 优先归属权利
// 平台方: 长期价值绑定
```

## ❓ 常见问题

### Q: 如何修改已创建的归属计划？
A: 智能合约不支持修改已创建的归属计划。如果需要调整，只能通过撤销(如果可撤销)后重新创建。

### Q: cliff期间受益人可以获得代币吗？
A: 不可以。在cliff期间，即使时间已过去，受益人也无法获得任何代币，直到cliff期结束。

### Q: 合约owner可以随意撤销归属计划吗？
A: 只有在创建时设置为"可撤销"的归属计划才能被撤销。不可撤销的计划任何人都无法停止。

### Q: 如何确保合约有足够的代币？
A: 在创建归属计划前，合约会检查代币余额。建议提前将所需代币转入合约地址。

### Q: 归属期间代币价格下跌怎么办？
A: 智能合约只按数量和时间释放代币，不考虑价格因素。这是归属机制的设计特点。

## 📈 Gas费用估算

| 操作 | 预估Gas | 备注 |
|------|---------|------|
| 创建归属计划 | ~150,000 | 首次创建受益人记录 |
| 释放代币 | ~80,000 | 包含代币转账 |
| 撤销归属计划 | ~100,000 | 如果有可释放代币 |
| 查询状态 | 免费 | view函数 |

## 🤝 贡献指南

欢迎提交Issues和Pull Requests来改进这个项目！

### 开发流程
1. Fork本项目
2. 创建feature分支
3. 提交您的更改
4. 创建Pull Request

### 代码规范
- 遵循Solidity风格指南
- 添加充分的注释
- 包含单元测试
- 更新相关文档

## 📄 许可证

MIT License - 详见LICENSE文件

## 🆘 支持与联系

如果您在使用过程中遇到问题，可以通过以下方式获取帮助：

- 创建GitHub Issue
- 查阅以太坊和Solidity官方文档  
- 参考OpenZeppelin合约库文档

---

> ⚠️ **风险提示**: 智能合约涉及资金安全，请在主网部署前充分测试，建议进行专业安全审计。

> 💡 **最佳实践**: 建议在测试网络(Sepolia、Goerli等)上完整测试所有功能后再部署到主网。