# Token Vesting Smart Contract Project Implementation

## Overview

This document provides complete implementation guidance for creating a Solidity smart contract project based on the existing TokenVesting.sol contract. Follow the step-by-step instructions below to create all necessary files and ensure the project can compile and deploy successfully.

## Project File Creation Guide

### Required Files to Create

You need to create the following files in your project directory:

1. **package.json** - Project dependencies and scripts
2. **hardhat.config.js** - Hardhat configuration
3. **contracts/mocks/MockERC20.sol** - Test token contract
4. **scripts/deploy.js** - Deployment script
5. **scripts/verify.js** - Contract verification script
6. **test/TokenVesting.test.js** - Test file
7. **.env** - Environment variables
8. **.gitignore** - Git ignore file

### Step 1: Create Project Structure

First, organize your existing files and create the directory structure:

```bash
# Create directories
mkdir -p contracts/mocks
mkdir -p scripts
mkdir -p test
mkdir -p deployments

# Move existing contract to contracts directory
mv TokenVesting.sol contracts/
```

### Step 2: Create package.json

Create `package.json` file in your project root:

```json
{
  "name": "token-vesting-contract",
  "version": "1.0.0",
  "description": "A comprehensive ERC20 token vesting smart contract with multiple beneficiaries support",
  "main": "index.js",
  "scripts": {
    "compile": "hardhat compile",
    "test": "hardhat test",
    "test:coverage": "hardhat coverage",
    "deploy:local": "hardhat run scripts/deploy.js --network hardhat",
    "deploy:sepolia": "hardhat run scripts/deploy.js --network sepolia",
    "deploy:mainnet": "hardhat run scripts/deploy.js --network mainnet",
    "verify:sepolia": "hardhat run scripts/verify.js --network sepolia",
    "verify:mainnet": "hardhat run scripts/verify.js --network mainnet",
    "setup:schedules": "hardhat run scripts/setup-schedules.js",
    "node": "hardhat node",
    "clean": "hardhat clean"
  },
  "keywords": ["ethereum", "solidity", "smart-contracts", "token-vesting", "defi", "blockchain"],
  "author": "Token Vesting Team",
  "license": "MIT",
  "devDependencies": {
    "@nomicfoundation/hardhat-toolbox": "^3.0.0",
    "@openzeppelin/contracts": "^4.9.0",
    "hardhat": "^2.17.0",
    "ethers": "^6.0.0",
    "chai": "^4.3.0",
    "mocha": "^10.0.0",
    "dotenv": "^16.0.0"
  },
  "dependencies": {
    "@openzeppelin/contracts": "^4.9.0"
  },
  "engines": {
    "node": ">=16.0.0"
  }
}
```

### Step 3: Create hardhat.config.js

Create `hardhat.config.js` file:

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      },
      metadata: {
        bytecodeHash: "none"
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337,
      gasPrice: "auto",
      gas: "auto",
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",
        count: 20
      }
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "https://rpc.sepolia.org",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto",
      gas: "auto"
    },
    mainnet: {
      url: process.env.MAINNET_RPC_URL || "https://eth-mainnet.alchemyapi.io/v2/your-api-key",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto",
      gas: "auto"
    }
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD"
  },
  mocha: {
    timeout: 40000
  }
};
```

### Step 4: Create MockERC20 Contract

Create `contracts/mocks/MockERC20.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockERC20
 * @dev A simple ERC20 token for testing purposes
 */
contract MockERC20 is ERC20, Ownable {
    uint8 private _decimals;
    
    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply
    ) ERC20(name, symbol) {
        _decimals = decimals_;
        _mint(msg.sender, initialSupply * 10**decimals_);
    }
    
    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }
    
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
    
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
```

### Step 5: Create Deployment Script

Create `scripts/deploy.js`:

```javascript
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Starting Token Vesting deployment...");
    
    const [deployer] = await ethers.getSigners();
    console.log(`Deploying contracts with account: ${deployer.address}`);
    console.log(`Account balance: ${ethers.formatEther(await deployer.provider.getBalance(deployer.address))} ETH`);
    
    // Deploy MockERC20 for testing (or use existing token address)
    let tokenAddress = process.env.TOKEN_ADDRESS;
    
    if (!tokenAddress) {
        console.log("\nDeploying MockERC20 token...");
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        const token = await MockERC20.deploy(
            process.env.TOKEN_NAME || "Test Token",
            process.env.TOKEN_SYMBOL || "TEST",
            process.env.TOKEN_DECIMALS || 18,
            process.env.TOKEN_INITIAL_SUPPLY || 1000000000
        );
        await token.waitForDeployment();
        tokenAddress = await token.getAddress();
        console.log(`MockERC20 deployed to: ${tokenAddress}`);
    } else {
        console.log(`Using existing token at: ${tokenAddress}`);
    }
    
    // Deploy TokenVesting contract
    console.log("\nDeploying TokenVesting contract...");
    const TokenVesting = await ethers.getContractFactory("TokenVesting");
    const vesting = await TokenVesting.deploy(tokenAddress);
    await vesting.waitForDeployment();
    const vestingAddress = await vesting.getAddress();
    
    console.log(`TokenVesting deployed to: ${vestingAddress}`);
    
    // Save deployment addresses
    const deployments = {
        network: hre.network.name,
        tokenAddress: tokenAddress,
        vestingAddress: vestingAddress,
        deployer: deployer.address,
        deploymentBlock: await ethers.provider.getBlockNumber(),
        timestamp: new Date().toISOString()
    };
    
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir);
    }
    
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deployments, null, 2));
    
    console.log("\n=== Deployment Summary ===");
    console.log(`Network: ${hre.network.name}`);
    console.log(`Token Address: ${tokenAddress}`);
    console.log(`Vesting Address: ${vestingAddress}`);
    console.log(`Deployment file saved: ${deploymentFile}`);
    
    return { tokenAddress, vestingAddress };
}

if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;
```

### Step 6: Create Test File

Create `test/TokenVesting.test.js`:

```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("TokenVesting", function () {
    let tokenVesting, mockToken, owner, beneficiary1, beneficiary2;
    const TOTAL_SUPPLY = ethers.parseEther("1000000");
    const VESTING_AMOUNT = ethers.parseEther("100000");
    const CLIFF_DURATION = 365 * 24 * 60 * 60; // 1 year
    const VESTING_DURATION = 4 * 365 * 24 * 60 * 60; // 4 years
    
    beforeEach(async function () {
        [owner, beneficiary1, beneficiary2] = await ethers.getSigners();
        
        // Deploy MockERC20
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        mockToken = await MockERC20.deploy("Test Token", "TEST", 18, 1000000);
        
        // Deploy TokenVesting
        const TokenVesting = await ethers.getContractFactory("TokenVesting");
        tokenVesting = await TokenVesting.deploy(await mockToken.getAddress());
        
        // Transfer tokens to vesting contract
        await mockToken.transfer(await tokenVesting.getAddress(), TOTAL_SUPPLY);
    });
    
    describe("Deployment", function () {
        it("Should set the correct token address", async function () {
            expect(await tokenVesting.token()).to.equal(await mockToken.getAddress());
        });
        
        it("Should set the correct owner", async function () {
            expect(await tokenVesting.owner()).to.equal(owner.address);
        });
    });
    
    describe("Creating Vesting Schedules", function () {
        it("Should create a vesting schedule successfully", async function () {
            const startTime = await time.latest();
            
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.emit(tokenVesting, "VestingScheduleCreated")
            .withArgs(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION
            );
        });
        
        it("Should reject invalid parameters", async function () {
            const startTime = await time.latest();
            
            // Zero beneficiary address
            await expect(
                tokenVesting.createVestingSchedule(
                    ethers.ZeroAddress,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Beneficiary cannot be zero address");
        });
    });
    
    describe("Token Release", function () {
        beforeEach(async function () {
            const startTime = await time.latest();
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
        });
        
        it("Should not release tokens before cliff", async function () {
            await expect(
                tokenVesting.connect(beneficiary1).release()
            ).to.be.revertedWith("No tokens available for release");
        });
        
        it("Should release tokens after cliff", async function () {
            // Fast forward past cliff
            await time.increase(CLIFF_DURATION + 100);
            
            const releasableBefore = await tokenVesting.releasableAmount(beneficiary1.address);
            expect(releasableBefore).to.be.gt(0);
            
            await expect(
                tokenVesting.connect(beneficiary1).release()
            ).to.emit(tokenVesting, "TokensReleased")
            .withArgs(beneficiary1.address, releasableBefore);
        });
    });
});
```

### Step 7: Create Environment File

```bash
# Network Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your-project-id
MAINNET_RPC_URL=https://mainnet.infura.io/v3/your-project-id

# Account Configuration
PRIVATE_KEY=your-private-key-here
DEPLOYER_ADDRESS=your-deployer-address

# Contract Verification
ETHERSCAN_API_KEY=your-etherscan-api-key

# Gas Reporting
REPORT_GAS=true
COINMARKETCAP_API_KEY=your-coinmarketcap-api-key

# Token Configuration
TOKEN_NAME=Test Token
TOKEN_SYMBOL=TEST
TOKEN_DECIMALS=18
TOKEN_INITIAL_SUPPLY=1000000000

# Vesting Configuration
VESTING_START_DELAY=0
DEFAULT_CLIFF_DURATION=31536000
DEFAULT_VESTING_DURATION=126144000
```

### Step 8: Create .gitignore File

Create `.gitignore` file:

```
# Dependencies
node_modules

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build artifacts
cache/
artifacts/
typechain-types/

# Coverage reports
coverage/
.nyc_output

# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Temporary files
*.tmp
*.temp
```

## Project Setup and Execution Guide

### Step 9: Install Dependencies

After creating all the files above, run:

```bash
# Install dependencies
npm install

# or if you prefer yarn
yarn install
```

### Step 10: Organize Existing Files

```bash
# Create the contracts directory
mkdir -p contracts

# Move existing TokenVesting.sol to contracts directory
mv TokenVesting.sol contracts/

# Keep vesting_deployment.js as reference but rename it
mv vesting_deployment.js scripts/legacy-vesting_deployment.js
```

### Step 11: Compile Contracts

```bash
npm run compile
```

This should compile successfully without errors.

### Step 12: Run Tests

```bash
npm run test
```

### Step 13: Deploy Locally

```bash
# Start local Hardhat network (in one terminal)
npm run node

# Deploy contracts (in another terminal)
npm run deploy:local
```

### Step 14: Deploy to Testnet

1. First, update your `.env` file with real values:
   - Add your private key
   - Add RPC URLs
   - Add Etherscan API key

2. Deploy to Sepolia testnet:

```bash
npm run deploy:sepolia
```

3. Verify contracts:

```bash
npm run verify:sepolia
```

## Verification Commands

To verify your setup is working correctly:

```bash
# Check if Hardhat is working
npx hardhat help

# Check compilation
npx hardhat compile

# Run tests
npx hardhat test

# Check available networks
npx hardhat config
```

## Final Project Structure

After creating all files, your project structure should look like:

```
token-vesting/
├── .env                            # Environment variables
├── .gitignore                     # Git ignore file
├── README.md                      # Existing documentation
├── README_cn.md                  # Existing Chinese documentation
├── hardhat.config.js             # Hardhat configuration
├── package.json                  # Project dependencies and scripts
├── contracts/
│   ├── TokenVesting.sol          # Main contract (moved from root)
│   └── mocks/
│       └── MockERC20.sol         # Test token contract
├── scripts/
│   ├── deploy.js                 # New deployment script
│   └── legacy-vesting_deployment.js # Original script (reference)
├── test/
│   └── TokenVesting.test.js      # Test file
└── deployments/                  # Will be created after deployment
    ├── hardhat.json
    ├── sepolia.json
    └── mainnet.json
```

## Troubleshooting

### Common Issues:

1. **Compilation errors**: Ensure OpenZeppelin contracts are installed correctly
2. **Missing dependencies**: Run `npm install` again
3. **Network issues**: Check RPC URLs in `.env` file
4. **Permission issues**: Ensure your account has sufficient ETH for gas

### Success Indicators:

- ✅ `npm run compile` completes without errors
- ✅ `npm run test` passes all tests
- ✅ `npm run deploy:local` creates deployment files
- ✅ Contract addresses are saved in `deployments/` directory

**This completes the transformation of your current project into a full Hardhat-based Solidity development environment that can compile, test, and deploy successfully.**

---

## Summary

你现在有了完整的项目文件创建指导！按照上述步骤创建所有文件后，你的项目将：

1. ✅ **可以正常编译** - 使用 `npm run compile`
2. ✅ **有完整的测试** - 使用 `npm run test` 
3. ✅ **可以本地部署** - 使用 `npm run deploy:local`
4. ✅ **可以部署到测试网和主网** - 使用相应的部署命令
5. ✅ **有合约验证功能** - 自动在 Etherscan 上验证

按照这个文档创建所有文件，你就拥有了一个完整的、可编译的 Solidity 智能合约项目！

```bash
# Network Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your-project-id
MAINNET_RPC_URL=https://mainnet.infura.io/v3/your-project-id

# Account Configuration
PRIVATE_KEY=your-private-key-here
DEPLOYER_ADDRESS=your-deployer-address

# Contract Verification
ETHERSCAN_API_KEY=your-etherscan-api-key

# Gas Reporting
REPORT_GAS=true
COINMARKETCAP_API_KEY=your-coinmarketcap-api-key

# Token Configuration
TOKEN_NAME=Test Token
TOKEN_SYMBOL=TEST
TOKEN_DECIMALS=18
TOKEN_INITIAL_SUPPLY=1000000000

# Vesting Configuration
VESTING_START_DELAY=0
DEFAULT_CLIFF_DURATION=31536000
DEFAULT_VESTING_DURATION=126144000
```

### Step 8: Create .gitignore File

Create `.gitignore` file:

```
# Dependencies
node_modules

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build artifacts
cache/
artifacts/
typechain-types/

# Coverage reports
coverage/
.nyc_output

# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Temporary files
*.tmp
*.temp
```

#### Contract Dependencies
| Contract | Purpose | Source |
|----------|---------|---------|
| IERC20 | Token interface standard | OpenZeppelin |
| ReentrancyGuard | Prevent reentrancy attacks | OpenZeppelin |
| Ownable | Access control mechanism | OpenZeppelin |
| MockERC20 | Test token for development | Custom implementation |

## Deployment Scripts Implementation

### Main Deployment Script (scripts/deploy.js)
```javascript
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Starting Token Vesting deployment...");
    
    const [deployer] = await ethers.getSigners();
    console.log(`Deploying contracts with account: ${deployer.address}`);
    console.log(`Account balance: ${ethers.formatEther(await deployer.provider.getBalance(deployer.address))} ETH`);
    
    // Deploy MockERC20 for testing (or use existing token address)
    let tokenAddress = process.env.TOKEN_ADDRESS;
    
    if (!tokenAddress) {
        console.log("\nDeploying MockERC20 token...");
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        const token = await MockERC20.deploy(
            process.env.TOKEN_NAME || "Test Token",
            process.env.TOKEN_SYMBOL || "TEST",
            process.env.TOKEN_DECIMALS || 18,
            process.env.TOKEN_INITIAL_SUPPLY || 1000000000
        );
        await token.waitForDeployment();
        tokenAddress = await token.getAddress();
        console.log(`MockERC20 deployed to: ${tokenAddress}`);
    } else {
        console.log(`Using existing token at: ${tokenAddress}`);
    }
    
    // Deploy TokenVesting contract
    console.log("\nDeploying TokenVesting contract...");
    const TokenVesting = await ethers.getContractFactory("TokenVesting");
    const vesting = await TokenVesting.deploy(tokenAddress);
    await vesting.waitForDeployment();
    const vestingAddress = await vesting.getAddress();
    
    console.log(`TokenVesting deployed to: ${vestingAddress}`);
    
    // Save deployment addresses
    const deployments = {
        network: hre.network.name,
        tokenAddress: tokenAddress,
        vestingAddress: vestingAddress,
        deployer: deployer.address,
        deploymentBlock: await ethers.provider.getBlockNumber(),
        timestamp: new Date().toISOString()
    };
    
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir);
    }
    
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deployments, null, 2));
    
    console.log("\n=== Deployment Summary ===");
    console.log(`Network: ${hre.network.name}`);
    console.log(`Token Address: ${tokenAddress}`);
    console.log(`Vesting Address: ${vestingAddress}`);
    console.log(`Deployment file saved: ${deploymentFile}`);
    
    return { tokenAddress, vestingAddress };
}

if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;
```

### Contract Verification Script (scripts/verify.js)
```javascript
const { run } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    const network = hre.network.name;
    const deploymentFile = path.join(__dirname, "../deployments", `${network}.json`);
    
    if (!fs.existsSync(deploymentFile)) {
        throw new Error(`Deployment file not found: ${deploymentFile}`);
    }
    
    const deployments = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
    
    console.log(`Verifying contracts on ${network}...`);
    
    // Verify MockERC20 if deployed
    if (deployments.tokenAddress && process.env.TOKEN_NAME) {
        try {
            console.log("Verifying MockERC20...");
            await run("verify:verify", {
                address: deployments.tokenAddress,
                constructorArguments: [
                    process.env.TOKEN_NAME || "Test Token",
                    process.env.TOKEN_SYMBOL || "TEST",
                    process.env.TOKEN_DECIMALS || 18,
                    process.env.TOKEN_INITIAL_SUPPLY || 1000000000
                ]
            });
            console.log("MockERC20 verified successfully");
        } catch (error) {
            console.log("MockERC20 verification failed:", error.message);
        }
    }
    
    // Verify TokenVesting
    try {
        console.log("Verifying TokenVesting...");
        await run("verify:verify", {
            address: deployments.vestingAddress,
            constructorArguments: [deployments.tokenAddress]
        });
        console.log("TokenVesting verified successfully");
    } catch (error) {
        console.log("TokenVesting verification failed:", error.message);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
```

## Core Features Implementation

### VestingSchedule Data Structure
| Field | Type | Description |
|-------|------|-------------|
| totalAmount | uint256 | Total tokens to vest |
| startTime | uint256 | Vesting start timestamp |
| cliffDuration | uint256 | Cliff period in seconds |
| vestingDuration | uint256 | Total vesting duration |
| released | uint256 | Amount already released |
| revocable | bool | Whether schedule can be revoked |
| revoked | bool | Whether schedule has been revoked |

### Vesting Calculation Logic
```mermaid
flowchart TD
    A[Current Time] --> B{Before Cliff?}
    B -->|Yes| C[Return 0]
    B -->|No| D{After Vesting End?}
    D -->|Yes| E[Return Total Amount]
    D -->|No| F[Calculate Linear Vesting]
    F --> G[vestedAmount = totalAmount * timeFromStart / vestingDuration]
    G --> H[releasableAmount = vestedAmount - released]
```

### Access Control Matrix
| Function | Owner Only | Beneficiary | Anyone |
|----------|------------|-------------|---------|
| createVestingSchedule | ✓ | ✗ | ✗ |
| release() | ✗ | ✓ | ✗ |
| release(address) | ✗ | ✗ | ✓ |
| revoke | ✓ | ✗ | ✗ |
| getVestingSchedule | ✗ | ✗ | ✓ |
| emergencyWithdraw | ✓ | ✗ | ✗ |

## Compilation Configuration

### Complete Package.json Configuration
```json
{
  "name": "token-vesting-contract",
  "version": "1.0.0",
  "description": "A comprehensive ERC20 token vesting smart contract with multiple beneficiaries support",
  "main": "index.js",
  "scripts": {
    "compile": "hardhat compile",
    "test": "hardhat test",
    "test:coverage": "hardhat coverage",
    "deploy:local": "hardhat run scripts/deploy.js --network hardhat",
    "deploy:sepolia": "hardhat run scripts/deploy.js --network sepolia",
    "deploy:mainnet": "hardhat run scripts/deploy.js --network mainnet",
    "verify:sepolia": "hardhat run scripts/verify.js --network sepolia",
    "verify:mainnet": "hardhat run scripts/verify.js --network mainnet",
    "setup:schedules": "hardhat run scripts/setup-schedules.js",
    "node": "hardhat node",
    "clean": "hardhat clean"
  },
  "keywords": ["ethereum", "solidity", "smart-contracts", "token-vesting", "defi", "blockchain"],
  "author": "Token Vesting Team",
  "license": "MIT",
  "devDependencies": {
    "@nomicfoundation/hardhat-toolbox": "^3.0.0",
    "@openzeppelin/contracts": "^4.9.0",
    "hardhat": "^2.17.0",
    "ethers": "^6.0.0",
    "chai": "^4.3.0",
    "mocha": "^10.0.0",
    "dotenv": "^16.0.0"
  },
  "dependencies": {
    "@openzeppelin/contracts": "^4.9.0"
  },
  "engines": {
    "node": ">=16.0.0"
  }
}
```

### Complete Hardhat Configuration (hardhat.config.js)
```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      },
      metadata: {
        bytecodeHash: "none"
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337,
      gasPrice: "auto",
      gas: "auto",
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",
        count: 20
      }
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "https://rpc.sepolia.org",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto",
      gas: "auto"
    },
    mainnet: {
      url: process.env.MAINNET_RPC_URL || "https://eth-mainnet.alchemyapi.io/v2/your-api-key",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto",
      gas: "auto"
    }
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD"
  },
  mocha: {
    timeout: 40000
  }
};
```

## Deployment Strategy

### Multi-Stage Deployment Process
```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Local as Local Network
    participant Test as Testnet
    participant Main as Mainnet
    
    Dev->>Local: 1. Deploy MockERC20
    Dev->>Local: 2. Deploy TokenVesting
    Dev->>Local: 3. Run Integration Tests
    
    Dev->>Test: 4. Deploy to Testnet
    Dev->>Test: 5. Verify Contracts
    Dev->>Test: 6. Setup Sample Schedules
    
    Dev->>Main: 7. Deploy to Mainnet
    Dev->>Main: 8. Transfer Ownership
    Dev->>Main: 9. Setup Production Schedules
```

### Contract Verification Requirements
| Network | Verification Tool | Configuration |
|---------|------------------|---------------|
| Local | Not Required | Hardhat Console |
| Sepolia | Etherscan API | Auto-verification |
| Mainnet | Etherscan API | Manual verification |

## Testing Strategy

### Test Coverage Areas
```mermaid
mindmap
  root((Testing))
    Unit Tests
      Contract Deployment
      Vesting Schedule Creation
      Token Release Logic
      Access Control
      Edge Cases
    Integration Tests
      Multi-beneficiary Scenarios
      Time-based Testing
      Error Handling
      Gas Optimization
    End-to-End Tests
      Complete Workflow
      Real Token Integration
      Network Deployment
```

## Testing Implementation

### Unit Tests (test/TokenVesting.test.js)
```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("TokenVesting", function () {
    let tokenVesting, mockToken, owner, beneficiary1, beneficiary2;
    const TOTAL_SUPPLY = ethers.parseEther("1000000");
    const VESTING_AMOUNT = ethers.parseEther("100000");
    const CLIFF_DURATION = 365 * 24 * 60 * 60; // 1 year
    const VESTING_DURATION = 4 * 365 * 24 * 60 * 60; // 4 years
    
    beforeEach(async function () {
        [owner, beneficiary1, beneficiary2] = await ethers.getSigners();
        
        // Deploy MockERC20
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        mockToken = await MockERC20.deploy("Test Token", "TEST", 18, 1000000);
        
        // Deploy TokenVesting
        const TokenVesting = await ethers.getContractFactory("TokenVesting");
        tokenVesting = await TokenVesting.deploy(await mockToken.getAddress());
        
        // Transfer tokens to vesting contract
        await mockToken.transfer(await tokenVesting.getAddress(), TOTAL_SUPPLY);
    });
    
    describe("Deployment", function () {
        it("Should set the correct token address", async function () {
            expect(await tokenVesting.token()).to.equal(await mockToken.getAddress());
        });
        
        it("Should set the correct owner", async function () {
            expect(await tokenVesting.owner()).to.equal(owner.address);
        });
    });
    
    describe("Creating Vesting Schedules", function () {
        it("Should create a vesting schedule successfully", async function () {
            const startTime = await time.latest();
            
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.emit(tokenVesting, "VestingScheduleCreated")
            .withArgs(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION
            );
        });
        
        it("Should reject invalid parameters", async function () {
            const startTime = await time.latest();
            
            // Zero beneficiary address
            await expect(
                tokenVesting.createVestingSchedule(
                    ethers.ZeroAddress,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Beneficiary cannot be zero address");
            
            // Zero amount
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    0,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Total amount must be greater than 0");
            
            // Cliff longer than vesting duration
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    VESTING_DURATION + 1,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Cliff cannot be longer than vesting duration");
        });
    });
    
    describe("Token Release", function () {
        beforeEach(async function () {
            const startTime = await time.latest();
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
        });
        
        it("Should not release tokens before cliff", async function () {
            await expect(
                tokenVesting.connect(beneficiary1).release()
            ).to.be.revertedWith("No tokens available for release");
        });
        
        it("Should release tokens after cliff", async function () {
            // Fast forward past cliff
            await time.increase(CLIFF_DURATION + 100);
            
            const releasableBefore = await tokenVesting.releasableAmount(beneficiary1.address);
            expect(releasableBefore).to.be.gt(0);
            
            await expect(
                tokenVesting.connect(beneficiary1).release()
            ).to.emit(tokenVesting, "TokensReleased")
            .withArgs(beneficiary1.address, releasableBefore);
        });
        
        it("Should calculate correct vested amount over time", async function () {
            // After cliff (1 year)
            await time.increase(CLIFF_DURATION);
            const vestedAfterCliff = await tokenVesting.vestedAmount(beneficiary1.address);
            
            // After 2 years total
            await time.increase(365 * 24 * 60 * 60);
            const vestedAfter2Years = await tokenVesting.vestedAmount(beneficiary1.address);
            
            // After 4 years total (full vesting)
            await time.increase(2 * 365 * 24 * 60 * 60);
            const vestedAfter4Years = await tokenVesting.vestedAmount(beneficiary1.address);
            
            expect(vestedAfter2Years).to.be.gt(vestedAfterCliff);
            expect(vestedAfter4Years).to.equal(VESTING_AMOUNT);
        });
    });
});
```

### Setup Vesting Schedules Script (scripts/setup-schedules.js)
```javascript
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Vesting configuration for different stakeholder groups
const VESTING_CONFIG = {
    TEAM: {
        cliffDuration: 12 * 30 * 24 * 60 * 60, // 12 months
        vestingDuration: 48 * 30 * 24 * 60 * 60, // 48 months
        revocable: false
    },
    INVESTOR: {
        cliffDuration: 6 * 30 * 24 * 60 * 60, // 6 months
        vestingDuration: 36 * 30 * 24 * 60 * 60, // 36 months
        revocable: true
    },
    ADVISOR: {
        cliffDuration: 3 * 30 * 24 * 60 * 60, // 3 months
        vestingDuration: 24 * 30 * 24 * 60 * 60, // 24 months
        revocable: true
    }
};

// Beneficiary configurations
const BENEFICIARIES = {
    team: [
        { address: "0x742d35Cc6634C0532925a3b8D45c7Bc4c1f5328e", amount: "5000000", role: "CEO" },
        { address: "0x8B5D8AC6d5a3C0F5E45A1F2B3C4D5E6F7890ABCD", amount: "3000000", role: "CTO" },
        { address: "0x1A2B3C4D5E6F7890123456789ABCDEF012345678", amount: "2000000", role: "Lead Developer" }
    ],
    investors: [
        { address: "0x9876543210FEDCBA0987654321FEDCBA09876543", amount: "10000000", role: "Series A Lead" },
        { address: "0xABCDEF0123456789ABCDEF0123456789ABCDEF01", amount: "7500000", role: "Strategic Investor" },
        { address: "0x567890ABCDEF1234567890ABCDEF1234567890AB", amount: "5000000", role: "Angel Investor" }
    ],
    advisors: [
        { address: "0x234567890ABCDEF1234567890ABCDEF123456789", amount: "1000000", role: "Technical Advisor" },
        { address: "0x890ABCDEF1234567890ABCDEF1234567890ABCDE", amount: "750000", role: "Marketing Advisor" },
        { address: "0xDEF1234567890ABCDEF1234567890ABCDEF12345", amount: "500000", role: "Legal Advisor" }
    ]
};

async function main() {
    const network = hre.network.name;
    const deploymentFile = path.join(__dirname, "../deployments", `${network}.json`);
    
    if (!fs.existsSync(deploymentFile)) {
        throw new Error(`Deployment file not found: ${deploymentFile}`);
    }
    
    const deployments = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
    const [signer] = await ethers.getSigners();
    
    console.log(`Setting up vesting schedules on ${network}...`);
    console.log(`Vesting contract: ${deployments.vestingAddress}`);
    console.log(`Using account: ${signer.address}`);
    
    const tokenVesting = await ethers.getContractAt("TokenVesting", deployments.vestingAddress);
    const startTime = Math.floor(Date.now() / 1000) + (process.env.VESTING_START_DELAY || 0);
    
    // Setup team vesting schedules
    console.log("\n=== Setting up Team Vesting Schedules ===");
    for (const member of BENEFICIARIES.team) {
        try {
            const amount = ethers.parseEther(member.amount);
            const tx = await tokenVesting.createVestingSchedule(
                member.address,
                amount,
                startTime,
                VESTING_CONFIG.TEAM.cliffDuration,
                VESTING_CONFIG.TEAM.vestingDuration,
                VESTING_CONFIG.TEAM.revocable
            );
            await tx.wait();
            console.log(`✓ ${member.role} (${member.address}): ${member.amount} tokens`);
        } catch (error) {
            console.log(`✗ Failed to create vesting for ${member.role}: ${error.message}`);
        }
    }
    
    // Setup investor vesting schedules
    console.log("\n=== Setting up Investor Vesting Schedules ===");
    for (const investor of BENEFICIARIES.investors) {
        try {
            const amount = ethers.parseEther(investor.amount);
            const tx = await tokenVesting.createVestingSchedule(
                investor.address,
                amount,
                startTime,
                VESTING_CONFIG.INVESTOR.cliffDuration,
                VESTING_CONFIG.INVESTOR.vestingDuration,
                VESTING_CONFIG.INVESTOR.revocable
            );
            await tx.wait();
            console.log(`✓ ${investor.role} (${investor.address}): ${investor.amount} tokens`);
        } catch (error) {
            console.log(`✗ Failed to create vesting for ${investor.role}: ${error.message}`);
        }
    }
    
    // Setup advisor vesting schedules
    console.log("\n=== Setting up Advisor Vesting Schedules ===");
    for (const advisor of BENEFICIARIES.advisors) {
        try {
            const amount = ethers.parseEther(advisor.amount);
            const tx = await tokenVesting.createVestingSchedule(
                advisor.address,
                amount,
                startTime,
                VESTING_CONFIG.ADVISOR.cliffDuration,
                VESTING_CONFIG.ADVISOR.vestingDuration,
                VESTING_CONFIG.ADVISOR.revocable
            );
            await tx.wait();
            console.log(`✓ ${advisor.role} (${advisor.address}): ${advisor.amount} tokens`);
        } catch (error) {
            console.log(`✗ Failed to create vesting for ${advisor.role}: ${error.message}`);
        }
    }
    
    // Display summary
    const beneficiaryCount = await tokenVesting.getBeneficiaryCount();
    console.log(`\n=== Setup Complete ===");
    console.log(`Total beneficiaries created: ${beneficiaryCount}`);
    console.log(`Vesting start time: ${new Date(startTime * 1000).toISOString()}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
```

## Security Implementation

## Security Best Practices

### Pre-Deployment Security Checklist
- [ ] **Code Review**: All contracts reviewed by multiple developers
- [ ] **Unit Testing**: 100% test coverage achieved
- [ ] **Integration Testing**: End-to-end scenarios tested
- [ ] **Static Analysis**: Slither analysis passed without critical issues
- [ ] **Gas Optimization**: Gas usage optimized and documented
- [ ] **Access Control**: Owner permissions properly configured
- [ ] **Parameter Validation**: All inputs validated correctly
- [ ] **Emergency Procedures**: Emergency withdrawal tested
- [ ] **Documentation**: All functions and workflows documented
- [ ] **Testnet Verification**: Deployed and tested on testnet

### Security Audit Recommendations
1. **Professional Audit**: Engage security firm for mainnet deployment
2. **Bug Bounty**: Consider bug bounty program post-deployment
3. **Multisig Ownership**: Use multisig wallet for contract ownership
4. **Gradual Rollout**: Start with smaller amounts for initial schedules
5. **Monitoring**: Implement on-chain monitoring and alerts

### Common Vulnerabilities Mitigated
- **Reentrancy**: Protected by ReentrancyGuard
- **Integer Overflow**: Solidity 0.8+ built-in protection
- **Access Control**: Ownable pattern implementation
- **Denial of Service**: Gas limit considerations
- **Front-running**: Minimal MEV exposure

### Audit Requirements
```mermaid
graph TD
    A[Code Review] --> B[Static Analysis]
    B --> C[Dynamic Testing]
    C --> D[Formal Verification]
    D --> E[External Audit]
    
    B1[Slither] --> B
    B2[Mythril] --> B
    
    C1[Echidna] --> C
    C2[Foundry Fuzz] --> C
    
    E1[Professional Audit] --> E
    E2[Bug Bounty] --> E
```

## Automation & Monitoring

### Automated Release System
```mermaid
flowchart LR
    A[Cron Job] --> B[Check Releasable]
    B --> C{Has Releasable?}
    C -->|Yes| D[Execute Release]
    C -->|No| E[Wait Next Cycle]
    D --> F[Log Transaction]
    F --> G[Notify Beneficiary]
    E --> A
```

### Monitoring Dashboard Features
| Metric | Description | Alert Threshold |
|--------|-------------|-----------------|
| Total Vested | Sum of all vested amounts | N/A |
| Pending Releases | Unreleased vested tokens | > 1M tokens |
| Active Schedules | Non-revoked schedules | N/A |
| Contract Balance | Token balance in contract | < 10% of total |

## Implementation Guide

### Project Setup Steps

1. **Initialize Project Structure**
```bash
# Create directory structure
mkdir -p contracts/mocks
mkdir -p scripts
mkdir -p test
mkdir -p deployments

# Move existing contract to proper location
mv TokenVesting.sol contracts/
mv vesting_deployment.js scripts/legacy/
```

2. **Install Dependencies**
```bash
npm install
# or
yarn install
```

3. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Compile Contracts**
```bash
npm run compile
```

5. **Run Tests**
```bash
npm run test
npm run test:coverage
```

6. **Deploy to Local Network**
```bash
# Start local hardhat node
npm run node

# Deploy contracts (in another terminal)
npm run deploy:local
```

7. **Deploy to Testnet**
```bash
npm run deploy:sepolia
npm run verify:sepolia
```

8. **Setup Vesting Schedules**
```bash
npm run setup:schedules
```

### Contract Organization

```
contracts/
├── TokenVesting.sol           # Main vesting contract
└── mocks/
    └── MockERC20.sol          # Test token contract
```

### Scripts Organization

```
scripts/
├── deploy.js                  # Main deployment script
├── verify.js                  # Contract verification
├── setup-schedules.js         # Vesting schedule setup
└── legacy/
    └── vesting_deployment.js  # Original deployment script
```

### Test Organization

```
test/
├── TokenVesting.test.js       # Unit tests
├── integration/
│   └── VestingWorkflow.test.js # Integration tests
└── fixtures/
    └── deploy.js              # Test fixtures
```

## Risk Management

### Deployment Risks & Mitigations
| Risk | Impact | Mitigation Strategy |
|------|--------|-------------------|
| Incorrect token address | High | Multi-signature verification |
| Insufficient gas | Medium | Gas estimation & buffer |
| Network congestion | Low | Flexible timing |
| Smart contract bugs | High | Comprehensive testing |

## Production Deployment Guide

### Mainnet Deployment Checklist
1. **Pre-deployment**
   - [ ] All tests passing on latest commit
   - [ ] Security audit completed
   - [ ] Gas estimation performed
   - [ ] Network congestion checked
   - [ ] Deployment account funded

2. **Deployment**
   - [ ] Deploy MockERC20 (if needed) or verify existing token
   - [ ] Deploy TokenVesting contract
   - [ ] Verify contracts on Etherscan
   - [ ] Transfer tokens to vesting contract
   - [ ] Test basic functionality

3. **Post-deployment**
   - [ ] Create initial vesting schedules
   - [ ] Transfer ownership to multisig
   - [ ] Document deployment addresses
   - [ ] Set up monitoring
   - [ ] Announce to stakeholders

### Deployment Cost Estimation
| Operation | Estimated Gas | Cost (20 gwei) |
|-----------|---------------|----------------|
| Deploy MockERC20 | ~1,200,000 | ~0.024 ETH |
| Deploy TokenVesting | ~2,800,000 | ~0.056 ETH |
| Create Vesting Schedule | ~150,000 | ~0.003 ETH |
| Token Transfer | ~65,000 | ~0.0013 ETH |
| **Total (10 schedules)** | **~4.3M** | **~0.086 ETH** |

### Post-Deployment Operations
```bash
# Monitor vesting schedules
npx hardhat run scripts/monitor.js --network mainnet

# Release tokens for beneficiaries
npx hardhat run scripts/release-tokens.js --network mainnet

# Generate vesting reports
npx hardhat run scripts/generate-reports.js --network mainnet
```

## Performance Optimization

### Gas Optimization Strategies
| Optimization | Description | Gas Savings |
|--------------|-------------|-------------|
| Batch Operations | Multiple schedules in one tx | ~50% per additional operation |
| Storage Packing | Efficient struct layout | ~20% storage operations |
| View Function Caching | Cache computed values | No gas cost |
| Event Indexing | Optimized event parameters | Improved query performance |

## Complete Project Setup Guide

### Step-by-Step Implementation

#### 1. Project Initialization
```bash
# Clone or create project directory
mkdir token-vesting-project && cd token-vesting-project

# Initialize npm project
npm init -y

# Install dependencies
npm install --save-dev @nomicfoundation/hardhat-toolbox @openzeppelin/contracts hardhat ethers chai mocha dotenv
npm install @openzeppelin/contracts
```

#### 2. Create Project Structure
```bash
# Create directories
mkdir -p contracts/mocks scripts test deployments

# Create configuration files
touch hardhat.config.js .env .gitignore
```

#### 3. File Creation Checklist
- [ ] Copy existing `TokenVesting.sol` to `contracts/`
- [ ] Create `contracts/mocks/MockERC20.sol`
- [ ] Create `hardhat.config.js` configuration
- [ ] Create `package.json` with dependencies
- [ ] Create `.env` file with environment variables
- [ ] Create deployment scripts in `scripts/`
- [ ] Create test files in `test/`

#### 4. Configuration Setup
```bash
# Copy environment template
echo "PRIVATE_KEY=your-private-key" > .env
echo "SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your-key" >> .env
echo "ETHERSCAN_API_KEY=your-etherscan-key" >> .env
```

### Troubleshooting Guide

#### Common Issues and Solutions

**1. Compilation Errors**
```
Error: Cannot resolve dependency
```
Solution: Ensure OpenZeppelin contracts are installed
```bash
npm install @openzeppelin/contracts
```

**2. Deployment Failures**
```
Error: insufficient funds
```
Solution: Ensure deployer account has sufficient ETH for gas

**3. Contract Verification Issues**
```
Error: Contract source code already verified
```
Solution: Contract already verified, skip verification step

**4. Network Connection Issues**
```
Error: network timeout
```
Solution: Check RPC URL and network connectivity

#### Debugging Commands
```bash
# Check Hardhat configuration
npx hardhat config

# Verify network connectivity
npx hardhat run scripts/check-network.js --network sepolia

# Check account balance
npx hardhat run scripts/check-balance.js --network sepolia

# Verify contract compilation
npx hardhat compile --force
```

### Migration from Existing Project

If you have an existing TokenVesting.sol project:

1. **Backup existing files**
```bash
cp TokenVesting.sol contracts/
cp vesting_deployment.js scripts/legacy/
```

2. **Update import paths**
- Ensure OpenZeppelin imports use correct versions
- Update any custom import paths

3. **Update deployment scripts**
- Replace legacy scripts with new Hardhat-compatible versions
- Update ABI and bytecode references

4. **Test migration**
```bash
npm run compile
npm run test
npm run deploy:local
```

### Final Verification

Before mainnet deployment, verify:
- [ ] All tests pass: `npm run test`
- [ ] Coverage is adequate: `npm run test:coverage`
- [ ] Local deployment works: `npm run deploy:local`
- [ ] Testnet deployment works: `npm run deploy:sepolia`
- [ ] Contract verification works: `npm run verify:sepolia`
- [ ] Vesting schedules can be created successfully
- [ ] Token release mechanism functions correctly
- [ ] Access controls are properly configured

## Development Workflow Summary

### Daily Development
```bash
# Start development
npm run node              # Terminal 1: Local blockchain
npm run deploy:local      # Terminal 2: Deploy contracts
npm run test              # Run tests
```

### Pre-Production Testing
```bash
npm run deploy:sepolia    # Deploy to testnet
npm run verify:sepolia    # Verify contracts
npm run setup:schedules   # Test vesting setup
```

### Production Deployment
```bash
npm run deploy:mainnet    # Deploy to mainnet
npm run verify:mainnet    # Verify contracts
npm run setup:schedules   # Setup real schedules
```

This completes the comprehensive implementation guide for the Token Vesting smart contract deployment project.