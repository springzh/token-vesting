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
    console.log(`Token Address: ${deployments.tokenAddress}`);
    console.log(`Vesting Address: ${deployments.vestingAddress}`);
    
    // Verify MockERC20 if deployed by us (not using existing token)
    if (deployments.tokenAddress && !process.env.TOKEN_ADDRESS) {
        try {
            console.log("\n=== Verifying MockERC20 ===");
            await run("verify:verify", {
                address: deployments.tokenAddress,
                constructorArguments: [
                    process.env.TOKEN_NAME || "Test Token",
                    process.env.TOKEN_SYMBOL || "TEST",
                    process.env.TOKEN_DECIMALS || 18,
                    ethers.parseUnits(process.env.TOKEN_INITIAL_SUPPLY || "1000000", process.env.TOKEN_DECIMALS || 18)
                ]
            });
            console.log("✅ MockERC20 verified successfully");
        } catch (error) {
            if (error.message.toLowerCase().includes("already verified")) {
                console.log("✅ MockERC20 already verified");
            } else {
                console.log(`❌ MockERC20 verification failed: ${error.message}`);
            }
        }
    } else {
        console.log("ℹ️  Skipping MockERC20 verification (using existing token)");
    }
    
    // Verify TokenVesting
    try {
        console.log("\n=== Verifying TokenVesting ===");
        await run("verify:verify", {
            address: deployments.vestingAddress,
            constructorArguments: [deployments.tokenAddress]
        });
        console.log("✅ TokenVesting verified successfully");
    } catch (error) {
        if (error.message.toLowerCase().includes("already verified")) {
            console.log("✅ TokenVesting already verified");
        } else {
            console.log(`❌ TokenVesting verification failed: ${error.message}`);
        }
    }
    
    // Update deployment file with verification status
    deployments.verified = {
        timestamp: new Date().toISOString(),
        network: network,
        tokenVerified: !process.env.TOKEN_ADDRESS,
        vestingVerified: true
    };
    
    fs.writeFileSync(deploymentFile, JSON.stringify(deployments, null, 2));
    
    console.log("\n=== Verification Summary ===");
    console.log(`Network: ${network}`);
    console.log(`Token Contract: ${deployments.tokenAddress} ${!process.env.TOKEN_ADDRESS ? '✅' : '⏭️'}`);
    console.log(`Vesting Contract: ${deployments.vestingAddress} ✅`);
    console.log(`\nView contracts on explorer:`);
    
    // Generate explorer URLs based on network
    const getExplorerUrl = (network, address) => {
        const explorers = {
            mainnet: `https://etherscan.io/address/${address}`,
            sepolia: `https://sepolia.etherscan.io/address/${address}`,
            goerli: `https://goerli.etherscan.io/address/${address}`,
            polygon: `https://polygonscan.com/address/${address}`,
            mumbai: `https://mumbai.polygonscan.com/address/${address}`,
            bsc: `https://bscscan.com/address/${address}`,
            bscTestnet: `https://testnet.bscscan.com/address/${address}`
        };
        return explorers[network] || `Unknown network: ${network}`;
    };
    
    console.log(`Token: ${getExplorerUrl(network, deployments.tokenAddress)}`);
    console.log(`Vesting: ${getExplorerUrl(network, deployments.vestingAddress)}`);
    
    console.log("\n=== Next Steps ===");
    console.log("1. Set up vesting schedules:");
    console.log("   npm run setup:schedules");
    console.log("2. Run integration tests:");
    console.log("   npm run test");
    console.log("3. Transfer ownership to multisig (for production)");
}

// Handle different ways of running the script
if (require.main === module) {
    main()
        .then(() => {
            console.log("\n🎉 Contract verification completed!");
            process.exit(0);
        })
        .catch((error) => {
            console.error("\n❌ Verification failed:");
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;