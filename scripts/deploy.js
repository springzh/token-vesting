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
            ethers.parseUnits(process.env.TOKEN_INITIAL_SUPPLY || "1000000", process.env.TOKEN_DECIMALS || 18)
        );
        await token.waitForDeployment();
        tokenAddress = await token.getAddress();
        console.log(`MockERC20 deployed to: ${tokenAddress}`);
        
        // Transfer some tokens to deployer for testing
        const transferAmount = ethers.parseUnits("100000", process.env.TOKEN_DECIMALS || 18);
        console.log(`Minting ${ethers.formatUnits(transferAmount, process.env.TOKEN_DECIMALS || 18)} tokens to deployer...`);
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
    
    // Transfer tokens to vesting contract if we deployed a new token
    if (!process.env.TOKEN_ADDRESS) {
        console.log("\nTransferring tokens to vesting contract...");
        const token = await ethers.getContractAt("MockERC20", tokenAddress);
        const transferAmount = ethers.parseUnits("500000", process.env.TOKEN_DECIMALS || 18);
        const tx = await token.transfer(vestingAddress, transferAmount);
        await tx.wait();
        console.log(`Transferred ${ethers.formatUnits(transferAmount, process.env.TOKEN_DECIMALS || 18)} tokens to vesting contract`);
    }
    
    // Save deployment addresses
    const deployments = {
        network: hre.network.name,
        tokenAddress: tokenAddress,
        vestingAddress: vestingAddress,
        deployer: deployer.address,
        deploymentBlock: await ethers.provider.getBlockNumber(),
        timestamp: new Date().toISOString(),
        gasUsed: {
            token: !process.env.TOKEN_ADDRESS ? "Deployed new MockERC20" : "Used existing token",
            vesting: "Deployed new TokenVesting"
        }
    };
    
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deployments, null, 2));
    
    console.log("\n=== Deployment Summary ===");
    console.log(`Network: ${hre.network.name}`);
    console.log(`Token Address: ${tokenAddress}`);
    console.log(`Vesting Address: ${vestingAddress}`);
    console.log(`Deployer: ${deployer.address}`);
    console.log(`Block Number: ${deployments.deploymentBlock}`);
    console.log(`Deployment file saved: ${deploymentFile}`);
    
    // Verify contract ownership
    console.log("\n=== Contract Verification ===");
    const vestingContract = await ethers.getContractAt("TokenVesting", vestingAddress);
    const owner = await vestingContract.owner();
    console.log(`TokenVesting owner: ${owner}`);
    console.log(`Owner matches deployer: ${owner.toLowerCase() === deployer.address.toLowerCase()}`);
    
    // Check token balance in vesting contract
    if (!process.env.TOKEN_ADDRESS) {
        const token = await ethers.getContractAt("MockERC20", tokenAddress);
        const balance = await token.balanceOf(vestingAddress);
        console.log(`Vesting contract token balance: ${ethers.formatUnits(balance, process.env.TOKEN_DECIMALS || 18)}`);
    }
    
    console.log("\n=== Next Steps ===");
    console.log("1. Verify contracts on Etherscan (if on testnet/mainnet):");
    console.log(`   npm run verify:${hre.network.name}`);
    console.log("2. Set up vesting schedules:");
    console.log("   npm run setup:schedules");
    console.log("3. Transfer ownership to multisig (for production)");
    
    return { tokenAddress, vestingAddress };
}

// Handle script execution
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("Deployment failed:");
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;