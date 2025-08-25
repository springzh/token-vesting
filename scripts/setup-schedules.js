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
    },
    COMMUNITY: {
        cliffDuration: 0, // No cliff
        vestingDuration: 12 * 30 * 24 * 60 * 60, // 12 months
        revocable: false
    }
};

// Sample beneficiary configurations (replace with actual addresses)
const BENEFICIARIES = {
    team: [
        { address: "0x742d35Cc6634C0532925a3b8D45c7Bc4c1f5328e", amount: "50000", role: "CEO" },
        { address: "0x8B5D8AC6d5a3C0F5E45A1F2B3C4D5E6F7890ABCD", amount: "30000", role: "CTO" },
        { address: "0x1A2B3C4D5E6F7890123456789ABCDEF012345678", amount: "20000", role: "Lead Developer" }
    ],
    investors: [
        { address: "0x9876543210FEDCBA0987654321FEDCBA09876543", amount: "100000", role: "Series A Lead" },
        { address: "0xABCDEF0123456789ABCDEF0123456789ABCDEF01", amount: "75000", role: "Strategic Investor" },
        { address: "0x567890ABCDEF1234567890ABCDEF1234567890AB", amount: "50000", role: "Angel Investor" }
    ],
    advisors: [
        { address: "0x234567890ABCDEF1234567890ABCDEF123456789", amount: "10000", role: "Technical Advisor" },
        { address: "0x890ABCDEF1234567890ABCDEF1234567890ABCDE", amount: "7500", role: "Marketing Advisor" },
        { address: "0xDEF1234567890ABCDEF1234567890ABCDEF12345", amount: "5000", role: "Legal Advisor" }
    ],
    community: [
        { address: "0x123456789ABCDEF123456789ABCDEF123456789A", amount: "25000", role: "Community Rewards" },
        { address: "0x456789ABCDEF123456789ABCDEF123456789ABCD", amount: "15000", role: "Partnership Rewards" }
    ]
};

async function loadDeployment() {
    const network = hre.network.name;
    const deploymentFile = path.join(__dirname, "../deployments", `${network}.json`);
    
    if (!fs.existsSync(deploymentFile)) {
        throw new Error(`Deployment file not found: ${deploymentFile}. Please run deployment first.`);
    }
    
    return JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
}

async function setupVestingSchedules(category, beneficiaries, config, vestingContract, decimals = 18) {
    console.log(`\n=== Setting up ${category.toUpperCase()} Vesting Schedules ===`);
    console.log(`Cliff Duration: ${config.cliffDuration / (30 * 24 * 60 * 60)} months`);
    console.log(`Vesting Duration: ${config.vestingDuration / (30 * 24 * 60 * 60)} months`);
    console.log(`Revocable: ${config.revocable}`);
    
    const results = [];
    
    for (const beneficiary of beneficiaries) {
        try {
            const amount = ethers.parseUnits(beneficiary.amount, decimals);
            const startTime = Math.floor(Date.now() / 1000) + (process.env.VESTING_START_DELAY || 0);
            
            console.log(`\nCreating vesting for ${beneficiary.role}:`);
            console.log(`  Address: ${beneficiary.address}`);
            console.log(`  Amount: ${beneficiary.amount} tokens`);
            
            const tx = await vestingContract.createVestingSchedule(
                beneficiary.address,
                amount,
                startTime,
                config.cliffDuration,
                config.vestingDuration,
                config.revocable
            );
            
            const receipt = await tx.wait();
            console.log(`  ✅ Transaction hash: ${tx.hash}`);
            console.log(`  ⛽ Gas used: ${receipt.gasUsed.toString()}`);
            
            results.push({
                ...beneficiary,
                amount: beneficiary.amount,
                txHash: tx.hash,
                gasUsed: receipt.gasUsed.toString(),
                startTime,
                cliffDuration: config.cliffDuration,
                vestingDuration: config.vestingDuration,
                revocable: config.revocable
            });
            
        } catch (error) {
            console.log(`  ❌ Failed to create vesting for ${beneficiary.role}: ${error.message}`);
            results.push({
                ...beneficiary,
                error: error.message
            });
        }
    }
    
    return results;
}

async function main() {
    console.log("🚀 Starting vesting schedules setup...");
    
    const [signer] = await ethers.getSigners();
    const deployments = await loadDeployment();
    
    console.log(`Network: ${hre.network.name}`);
    console.log(`Deployer: ${signer.address}`);
    console.log(`Vesting contract: ${deployments.vestingAddress}`);
    
    const tokenVesting = await ethers.getContractAt("TokenVesting", deployments.vestingAddress);
    
    // Verify contract ownership
    const owner = await tokenVesting.owner();
    if (owner.toLowerCase() !== signer.address.toLowerCase()) {
        throw new Error(`Only contract owner can create vesting schedules. Owner: ${owner}, Signer: ${signer.address}`);
    }
    
    // Get contract token info
    const tokenAddress = await tokenVesting.token();
    const token = await ethers.getContractAt("MockERC20", tokenAddress);
    let decimals = 18;
    try {
        decimals = await token.decimals();
    } catch (error) {
        console.log("Warning: Could not get token decimals, using default 18");
    }
    
    console.log(`Token address: ${tokenAddress}`);
    console.log(`Token decimals: ${decimals}`);
    
    // Check vesting contract token balance
    const balance = await token.balanceOf(tokenVesting.target);
    console.log(`Vesting contract balance: ${ethers.formatUnits(balance, decimals)} tokens`);
    
    const setupResults = {};
    
    // Setup different categories of vesting schedules
    for (const [category, beneficiaries] of Object.entries(BENEFICIARIES)) {
        const config = VESTING_CONFIG[category.toUpperCase()];
        if (!config) {
            console.log(`⚠️  No configuration found for category: ${category}`);
            continue;
        }
        
        setupResults[category] = await setupVestingSchedules(
            category,
            beneficiaries,
            config,
            tokenVesting,
            decimals
        );
    }
    
    // Generate summary
    const summary = {
        network: hre.network.name,
        vestingAddress: deployments.vestingAddress,
        tokenAddress: tokenAddress,
        setupTimestamp: new Date().toISOString(),
        totalSchedules: 0,
        successfulSchedules: 0,
        failedSchedules: 0,
        results: setupResults
    };
    
    for (const [category, results] of Object.entries(setupResults)) {
        summary.totalSchedules += results.length;
        summary.successfulSchedules += results.filter(r => !r.error).length;
        summary.failedSchedules += results.filter(r => r.error).length;
    }
    
    // Save setup results
    const setupFile = path.join(__dirname, "../deployments", `${hre.network.name}-vesting-setup.json`);
    fs.writeFileSync(setupFile, JSON.stringify(summary, null, 2));
    
    // Display final summary
    console.log(`\n=== Setup Complete ===`);
    console.log(`Total schedules: ${summary.totalSchedules}`);
    console.log(`Successful: ${summary.successfulSchedules}`);
    console.log(`Failed: ${summary.failedSchedules}`);
    console.log(`Setup file saved: ${setupFile}`);
    
    // Get final beneficiary count
    const beneficiaryCount = await tokenVesting.getBeneficiaryCount();
    console.log(`Current beneficiaries in contract: ${beneficiaryCount}`);
    
    if (summary.failedSchedules > 0) {
        console.log("\n⚠️  Some vesting schedules failed to be created. Check the setup file for details.");
    }
    
    console.log("\n=== Next Steps ===");
    console.log("1. Verify all vesting schedules were created correctly");
    console.log("2. Run integration tests to validate functionality");
    console.log("3. Consider transferring ownership to multisig for production");
    
    return summary;
}

// Handle different ways of running the script
if (require.main === module) {
    main()
        .then(() => {
            console.log("\n🎉 Vesting schedules setup completed!");
            process.exit(0);
        })
        .catch((error) => {
            console.error("\n❌ Setup failed:");
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;