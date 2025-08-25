# Token Vesting Contract

A comprehensive ERC20 token vesting smart contract that supports multiple beneficiaries, diverse vesting schedules, cliff periods, and linear release mechanisms.

## 📋 Project Overview

Token Vesting Contract is an Ethereum-based smart contract system designed for project teams to manage token distribution. It supports creating personalized token vesting schedules for different stakeholders (team members, investors, advisors, etc.), ensuring tokens are released gradually according to predetermined timelines.

## ✨ Key Features

### 🔐 Core Functionality
- **Multi-beneficiary Support**: Create independent vesting schedules for unlimited beneficiaries
- **Flexible Vesting Parameters**: 
  - Customizable start time
  - Configurable cliff periods (lock-up periods)
  - Linear vesting duration
  - Revocable/non-revocable options
- **Security Mechanisms**: 
  - ReentrancyGuard for reentrancy attack protection
  - Ownable access control
  - Comprehensive parameter validation

### 📊 Management Features
- **Vesting Status Queries**: Real-time viewing of vested, releasable, and released token amounts
- **Batch Operation Support**: Bulk creation of vesting schedules through deployment scripts
- **Emergency Withdrawal**: Emergency token withdrawal functionality for contract owners

### 🚀 Automation Support
- **Automatic Release Mechanism**: Anyone can trigger token releases for beneficiaries
- **Scheduled Task Support**: Provides automation script templates for periodic releases

## 📁 Project Structure

```
token-vesting/
├── TokenVesting.sol          # Main vesting smart contract
├── vesting_deployment.js     # Deployment and management script
└── README.md                 # Project documentation
```

## 🛠️ Technology Stack

- **Solidity**: ^0.8.19
- **OpenZeppelin**: Secure smart contract library
- **ethers.js**: Ethereum interaction library
- **Node.js**: Deployment script runtime environment

## 📋 Prerequisites

- Node.js >= 14.0.0
- npm or yarn
- Ethereum wallet (MetaMask, etc.)
- Sufficient ETH for gas fees

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install ethers @openzeppelin/contracts
```

### 2. Deploy Contract

1. **Deploy ERC20 Token Contract** (if not already deployed)
2. **Deploy Vesting Contract**:

```javascript
const { VestingManager } = require('./vesting_deployment.js');

// Initialize provider and signer
const provider = new ethers.providers.JsonRpcProvider("YOUR_RPC_URL");
const signer = new ethers.Wallet("YOUR_PRIVATE_KEY", provider);

// Deploy vesting contract
const tokenAddress = "YOUR_TOKEN_CONTRACT_ADDRESS";
const vestingContract = await VestingManager.deploy(signer, tokenAddress);
```

### 3. Create Vesting Schedule

```javascript
const vestingManager = new VestingManager(
    provider,
    vestingContract.address,
    tokenAddress
);

// Create vesting schedule for team member
await vestingContract.createVestingSchedule(
    "0xBeneficiaryAddress",
    ethers.utils.parseEther("1000000"), // 1M tokens
    Math.floor(Date.now() / 1000),      // Start from current time
    12 * 30 * 24 * 60 * 60,            // 12-month cliff period
    48 * 30 * 24 * 60 * 60,            // 48-month total vesting period
    false                               // Non-revocable
);
```

## 📖 Detailed Usage Guide

### Vesting Schedule Types Examples

#### 1. Team Member Vesting (Recommended Configuration)
- **Cliff Period**: 12 months
- **Total Vesting Period**: 48 months
- **Revocable**: No
- **Release Method**: Linear release after cliff

#### 2. Investor Vesting (Recommended Configuration)
- **Cliff Period**: 6 months
- **Total Vesting Period**: 36-48 months
- **Revocable**: Yes (in case of disputes)
- **Release Method**: Linear release after cliff

#### 3. Advisor Vesting (Recommended Configuration)
- **Cliff Period**: 3 months
- **Total Vesting Period**: 24 months
- **Revocable**: Yes
- **Release Method**: Linear release after cliff

### Key Function Descriptions

#### Create Vesting Schedule
```solidity
function createVestingSchedule(
    address beneficiary,      // Beneficiary address
    uint256 totalAmount,      // Total token amount
    uint256 startTime,        // Start timestamp
    uint256 cliffDuration,    // Cliff duration (seconds)
    uint256 vestingDuration,  // Total vesting duration (seconds)
    bool revocable           // Whether revocable
) external onlyOwner
```

#### Release Tokens
```solidity
// Self-release by beneficiary
function release() external

// Release for others (callable by anyone)
function release(address beneficiary) external
```

#### Query Vesting Status
```solidity
function getVestingSchedule(address beneficiary) 
    external view returns (
        uint256 totalAmount,    // Total amount
        uint256 startTime,      // Start time
        uint256 cliffDuration,  // Cliff duration
        uint256 vestingDuration,// Vesting duration
        uint256 released,       // Released amount
        uint256 releasable,     // Releasable amount
        uint256 vested,         // Vested amount
        bool revocable,         // Whether revocable
        bool revoked           // Whether revoked
    )
```

## 🔧 Management Script Usage

### Batch Setup Vesting Schedules

```javascript
const { VestingManager, VESTING_CONFIG } = require('./vesting_deployment.js');

// Initialize manager
const vestingManager = new VestingManager(provider, contractAddress, tokenAddress);

// Batch create vesting schedules
await vestingManager.setupVestingSchedules(signer);
```

### View Vesting Summary

```javascript
// Get vesting status for all beneficiaries
const summary = await vestingManager.getVestingSummary();
console.table(summary);
```

### Automated Token Release

```javascript
// Set up scheduled task (e.g., monthly execution)
const { automatedMonthlyRelease } = require('./vesting_deployment.js');

// Call in cron job
automatedMonthlyRelease();
```

## 🔒 Security Considerations

### Smart Contract Security
- ✅ **Reentrancy Attack Protection**: Uses ReentrancyGuard
- ✅ **Access Control**: Uses Ownable pattern
- ✅ **Parameter Validation**: Complete input validation
- ✅ **Overflow Protection**: Solidity 0.8+ built-in overflow checks

### Best Practices
1. **Thorough Testing Before Deployment**: Verify all functionality on test networks
2. **Code Audit**: Recommend third-party security audits
3. **Permission Management**: Use multi-sig wallets as contract owner
4. **Monitoring Mechanism**: Set up event listening and alert systems

## 📅 Time Calculations

### Common Time Unit Conversions
```javascript
const SECONDS_PER_MONTH = 30 * 24 * 60 * 60;  // 2,592,000 seconds
const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;  // 31,536,000 seconds

// Example: Calculate seconds for different periods
const cliffPeriods = {
    "3 months": 3 * SECONDS_PER_MONTH,
    "6 months": 6 * SECONDS_PER_MONTH,
    "12 months": 12 * SECONDS_PER_MONTH
};
```

## 🎯 Typical Use Cases

### 1. Startup Token Distribution
```javascript
// Team (30%): 4-year vesting, 1-year cliff
// Investors (25%): 3-year vesting, 6-month cliff  
// Advisors (5%): 2-year vesting, 3-month cliff
// Community Incentives (40%): Batch releases
```

### 2. DeFi Protocol Token Economics
```javascript
// Core Team: Long-term incentives, prevent early dumping
// Liquidity Mining: Gradual release, maintain liquidity
// DAO Treasury: Community governance control
```

### 3. NFT Project Revenue Sharing
```javascript
// Creators: Continuous revenue sharing
// Early Supporters: Priority vesting rights
// Platform: Long-term value alignment
```

## ❓ Frequently Asked Questions

### Q: How to modify an existing vesting schedule?
A: Smart contracts do not support modifying existing vesting schedules. If adjustments are needed, you can only revoke (if revocable) and recreate.

### Q: Can beneficiaries receive tokens during cliff period?
A: No. During the cliff period, beneficiaries cannot receive any tokens even if time has passed, until the cliff period ends.

### Q: Can contract owner revoke vesting schedules at will?
A: Only vesting schedules set as "revocable" during creation can be revoked. Non-revocable schedules cannot be stopped by anyone.

### Q: How to ensure the contract has sufficient tokens?
A: Before creating vesting schedules, the contract checks token balance. It's recommended to transfer required tokens to the contract address in advance.

### Q: What if token price drops during vesting period?
A: Smart contracts only release tokens based on quantity and time, not considering price factors. This is a design feature of the vesting mechanism.

## 📈 Gas Fee Estimates

| Operation | Estimated Gas | Notes |
|-----------|---------------|--------|
| Create Vesting Schedule | ~150,000 | First-time beneficiary record creation |
| Release Tokens | ~80,000 | Including token transfer |
| Revoke Vesting Schedule | ~100,000 | If there are releasable tokens |
| Query Status | Free | view function |

## 🤝 Contributing Guidelines

Welcome to submit Issues and Pull Requests to improve this project!

### Development Process
1. Fork this project
2. Create feature branch
3. Submit your changes
4. Create Pull Request

### Code Standards
- Follow Solidity style guide
- Add comprehensive comments
- Include unit tests
- Update related documentation

## 📄 License

MIT License - See LICENSE file for details

## 🆘 Support & Contact

If you encounter issues during usage, you can get help through:

- Create GitHub Issues
- Refer to Ethereum and Solidity official documentation  
- Reference OpenZeppelin contract library documentation

---

> ⚠️ **Risk Warning**: Smart contracts involve financial security. Please test thoroughly before mainnet deployment and consider professional security audits.

> 💡 **Best Practice**: Recommend testing all functionality completely on test networks (Sepolia, Goerli, etc.) before deploying to mainnet.