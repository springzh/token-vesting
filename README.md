# Token Vesting Smart Contract

A comprehensive and secure ERC20 token vesting smart contract system that supports multiple beneficiaries, diverse vesting schedules, cliff periods, and linear release mechanisms.

## 📋 Project Overview

The Token Vesting Contract is an Ethereum-based smart contract system designed for project teams to manage token distribution. It supports creating personalized token vesting schedules for different stakeholders (team members, investors, advisors, etc.), ensuring tokens are released gradually according to predetermined timelines.

## ✨ Key Features

### 🔐 Core Functionality
- **Multi-beneficiary Support**: Create independent vesting schedules for unlimited beneficiaries
- **Flexible Vesting Parameters**: 
  - Customizable start time for each schedule
  - Configurable cliff periods (lock-up periods before any tokens are released)
  - Linear vesting duration with proportional token release
  - Revocable/non-revocable options for different stakeholder types
- **Security Mechanisms**: 
  - ReentrancyGuard protection against reentrancy attacks
  - Ownable access control for administrative functions
  - Comprehensive parameter validation and error handling

### 📊 Management Features
- **Real-time Vesting Status**: Query vested, releasable, and released token amounts at any time
- **Batch Operation Support**: Bulk creation of vesting schedules through deployment scripts
- **Emergency Controls**: Emergency token withdrawal functionality for contract owners
- **Automated Release**: Anyone can trigger token releases for beneficiaries (gas-efficient for large distributions)

### 🚀 Automation Support
- **Permissionless Releases**: Any user can trigger token releases for any beneficiary
- **Scheduled Task Compatible**: Provides automation script templates for periodic releases
- **Mass Release Operations**: Efficient batch processing for multiple beneficiaries

## 🛠️ Technology Stack

- **Solidity**: ^0.8.19 with latest security features
- **Hardhat**: Development framework with comprehensive tooling
- **OpenZeppelin**: Industry-standard secure smart contract library
- **Ethers.js**: Modern Ethereum interaction library
- **Mocha/Chai**: Comprehensive testing framework

## 📋 Prerequisites

- Node.js >= 16.0.0
- npm or yarn package manager
- Ethereum wallet (MetaMask, etc.)
- Sufficient ETH for deployment and gas fees
- Basic understanding of smart contracts and token vesting

## 🚀 Quick Start

### 1. Installation

```bash
# Clone the repository
git clone <repository-url>
cd token-vesting

# Install dependencies
npm install

# Create environment configuration
cp .env.example .env
```

### 2. Configuration

Edit the `.env` file with your configuration:

```bash
# Network Configuration
SEPOLIA_RPC_URL=https://rpc.sepolia.org
MAINNET_RPC_URL=https://eth-mainnet.alchemyapi.io/v2/your-api-key

# Deployment Configuration
PRIVATE_KEY=your-private-key-here
ETHERSCAN_API_KEY=your-etherscan-api-key

# Token Configuration (optional - will deploy MockERC20 if not provided)
TOKEN_ADDRESS=0x...  # Existing token address
TOKEN_NAME=YourToken
TOKEN_SYMBOL=YTK
TOKEN_DECIMALS=18
TOKEN_INITIAL_SUPPLY=1000000

# Vesting Configuration
VESTING_START_DELAY=0  # Delay in seconds before vesting starts
```

### 3. Compilation

```bash
# Compile smart contracts
npm run compile

# Run tests to ensure everything works
npm run test
```

### 4. Deployment

```bash
# Deploy to Sepolia testnet
npm run deploy:sepolia

# Deploy to mainnet (be careful!)
npm run deploy:mainnet

# Verify contracts on Etherscan
npm run verify:sepolia
```

## 📁 Project Structure

```
token-vesting/
├── contracts/                    # Smart contract source files
│   ├── TokenVesting.sol         # Main vesting contract
│   └── mocks/
│       └── MockERC20.sol        # Test token contract
├── scripts/                     # Deployment and management scripts
│   ├── deploy.js               # Main deployment script
│   ├── verify.js               # Contract verification script
│   └── setup-schedules.js      # Vesting schedule setup script
├── test/                       # Test suite
│   ├── TokenVesting.test.js    # Unit tests
│   └── integration/
│       └── VestingWorkflow.test.js  # Integration tests
├── deployments/                # Deployment artifacts (auto-generated)
├── hardhat.config.js          # Hardhat configuration
├── package.json               # Dependencies and scripts
└── README.md                  # This file
```

## 📝 Smart Contract Documentation

### TokenVesting.sol

The main vesting contract that manages token distribution schedules.

#### Key Functions

##### Administrative Functions (Owner Only)

```solidity
function createVestingSchedule(
    address beneficiary,      // Beneficiary address
    uint256 totalAmount,      // Total token amount to vest
    uint256 startTime,        // Vesting start timestamp
    uint256 cliffDuration,    // Cliff duration in seconds
    uint256 vestingDuration,  // Total vesting duration in seconds
    bool revocable           // Whether the schedule can be revoked
) external onlyOwner
```

```solidity
function revoke(address beneficiary) external onlyOwner
```

```solidity
function emergencyWithdraw(uint256 amount) external onlyOwner
```

##### Public Functions

```solidity
// Self-release by beneficiary
function release() external

// Release for others (callable by anyone)
function release(address beneficiary) external
```

##### View Functions

```solidity
function getVestingSchedule(address beneficiary) 
    external view returns (
        uint256 totalAmount,    // Total amount to be vested
        uint256 startTime,      // Start timestamp
        uint256 cliffDuration,  // Cliff duration in seconds
        uint256 vestingDuration,// Total vesting duration in seconds
        uint256 released,       // Amount already released
        uint256 releasable,     // Amount currently releasable
        uint256 vested,         // Amount currently vested
        bool revocable,         // Whether revocable
        bool revoked           // Whether revoked
    )
```

```solidity
function releasableAmount(address beneficiary) external view returns (uint256)
function vestedAmount(address beneficiary) external view returns (uint256)
function getBeneficiaries() external view returns (address[] memory)
function getBeneficiaryCount() external view returns (uint256)
```

## 🔧 Usage Examples

### Creating Vesting Schedules

```javascript
const { ethers } = require("hardhat");

async function createTeamVesting() {
    const tokenVesting = await ethers.getContractAt("TokenVesting", vestingAddress);
    
    // Create 4-year vesting with 1-year cliff for team member
    await tokenVesting.createVestingSchedule(
        "0x742d35Cc6634C0532925a3b8D45c7Bc4c1f5328e", // beneficiary
        ethers.parseEther("100000"),                     // 100,000 tokens
        Math.floor(Date.now() / 1000),                   // start now
        365 * 24 * 60 * 60,                             // 1 year cliff
        4 * 365 * 24 * 60 * 60,                         // 4 year vesting
        false                                            // non-revocable
    );
}
```

### Releasing Tokens

```javascript
async function releaseTokens(beneficiaryAddress) {
    const tokenVesting = await ethers.getContractAt("TokenVesting", vestingAddress);
    
    // Check releasable amount
    const releasable = await tokenVesting.releasableAmount(beneficiaryAddress);
    console.log(`Releasable: ${ethers.formatEther(releasable)} tokens`);
    
    // Release tokens (can be called by anyone)
    if (releasable > 0) {
        await tokenVesting["release(address)"](beneficiaryAddress);
        console.log("Tokens released successfully!");
    }
}
```

### Querying Vesting Status

```javascript
async function checkVestingStatus(beneficiaryAddress) {
    const tokenVesting = await ethers.getContractAt("TokenVesting", vestingAddress);
    
    const schedule = await tokenVesting.getVestingSchedule(beneficiaryAddress);
    
    console.log({
        totalAmount: ethers.formatEther(schedule.totalAmount),
        released: ethers.formatEther(schedule.released),
        releasable: ethers.formatEther(schedule.releasable),
        vested: ethers.formatEther(schedule.vested),
        revocable: schedule.revocable,
        revoked: schedule.revoked
    });
}
```

## 🎯 Recommended Vesting Configurations

### Team Members
- **Cliff Period**: 12 months (industry standard)
- **Total Vesting**: 48 months (4 years)
- **Revocable**: No (for employee protection)
- **Release**: Linear after cliff

### Investors
- **Cliff Period**: 6-12 months
- **Total Vesting**: 24-36 months
- **Revocable**: Yes (for dispute resolution)
- **Release**: Linear after cliff

### Advisors
- **Cliff Period**: 3-6 months
- **Total Vesting**: 24 months
- **Revocable**: Yes
- **Release**: Linear after cliff

### Community/Rewards
- **Cliff Period**: 0-3 months
- **Total Vesting**: 12-24 months
- **Revocable**: No
- **Release**: Linear or immediate

## 🧪 Testing

The project includes comprehensive test coverage:

```bash
# Run all tests
npm run test

# Run tests with gas reporting
REPORT_GAS=true npm run test

# Run tests with coverage (if configured)
npm run test:coverage
```

### Test Coverage

- ✅ Contract deployment and initialization
- ✅ Vesting schedule creation with validation
- ✅ Token release mechanisms (self and third-party)
- ✅ Cliff period enforcement
- ✅ Linear vesting calculations
- ✅ Schedule revocation functionality
- ✅ Emergency withdrawal capabilities
- ✅ Access control and permissions
- ✅ Edge cases and error conditions
- ✅ Integration workflows with multiple beneficiaries

## 🚀 Deployment Guide

### Testnet Deployment (Sepolia)

1. **Prepare Environment**
   ```bash
   # Ensure you have testnet ETH
   # Configure .env with Sepolia RPC URL and private key
   ```

2. **Deploy Contracts**
   ```bash
   npm run deploy:sepolia
   ```

3. **Verify Contracts**
   ```bash
   npm run verify:sepolia
   ```

4. **Setup Vesting Schedules**
   ```bash
   npm run setup:schedules
   ```

### Mainnet Deployment

1. **Security Checklist**
   - [ ] Audit smart contracts thoroughly
   - [ ] Test extensively on testnets
   - [ ] Prepare multisig wallet for ownership
   - [ ] Calculate gas costs and prepare sufficient ETH
   - [ ] Have emergency procedures in place

2. **Deploy to Mainnet**
   ```bash
   npm run deploy:mainnet
   ```

3. **Post-Deployment**
   - Verify contracts on Etherscan
   - Transfer ownership to multisig
   - Set up monitoring and alerts
   - Document all addresses and configurations

## 📊 Gas Optimization

The contract is optimized for gas efficiency:

- **Packed structs** to minimize storage slots
- **Efficient loops** in batch operations
- **Minimal external calls** in critical paths
- **Optimized compiler settings** with `viaIR` enabled

### Estimated Gas Costs (Sepolia)

| Operation | Gas Cost |
|-----------|----------|
| Deploy TokenVesting | ~2,500,000 |
| Create Vesting Schedule | ~150,000 |
| Release Tokens | ~80,000 |
| Revoke Schedule | ~100,000 |
| Emergency Withdraw | ~50,000 |

## 🔒 Security Considerations

### Smart Contract Security

- **ReentrancyGuard**: Protects against reentrancy attacks
- **Access Control**: Proper role-based permissions
- **Input Validation**: Comprehensive parameter checking
- **Integer Overflow**: Safe math operations (Solidity 0.8+)
- **External Calls**: Minimal and safe external interactions

### Operational Security

- **Multisig Ownership**: Transfer ownership to multisig for production
- **Time Delays**: Consider implementing time delays for critical operations
- **Emergency Procedures**: Have plans for emergency situations
- **Regular Audits**: Schedule periodic security reviews

## 🐛 Troubleshooting

### Common Issues

**Compilation Errors**
```bash
# Clear cache and recompile
npm run clean
npm run compile
```

**Test Failures**
```bash
# Run specific test file
npx hardhat test test/TokenVesting.test.js

# Run with verbose output
npx hardhat test --verbose
```

**Deployment Issues**
- Check network configuration in `hardhat.config.js`
- Ensure sufficient ETH balance for gas fees
- Verify private key and RPC URL in `.env`

**Transaction Reverts**
- Check contract state and permissions
- Ensure token balance is sufficient in vesting contract
- Verify cliff period hasn't started yet for releases

## 📚 Additional Resources

- [OpenZeppelin Documentation](https://docs.openzeppelin.com/)
- [Hardhat Documentation](https://hardhat.org/docs)
- [Solidity Documentation](https://docs.soliditylang.org/)
- [Ethereum Development Best Practices](https://consensys.github.io/smart-contract-best-practices/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

This smart contract system is provided as-is. While extensively tested, use at your own risk. Always conduct thorough testing and consider professional security audits before deploying to mainnet with significant value.

---

**Built with ❤️ for the Ethereum ecosystem**