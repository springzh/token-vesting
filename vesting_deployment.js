// Deployment and usage example for Token Vesting Contract
// This example shows how to set up vesting for different stakeholder groups

const { ethers } = require("ethers");

// Example configuration for a typical L1 blockchain project
const VESTING_CONFIG = {
    // 4 years = 48 months = 48 * 30 * 24 * 60 * 60 seconds
    VESTING_DURATION: 48 * 30 * 24 * 60 * 60, // 4 years in seconds
    
    // Different cliff periods for different groups
    TEAM_CLIFF: 12 * 30 * 24 * 60 * 60,      // 12 months for team
    INVESTOR_CLIFF: 6 * 30 * 24 * 60 * 60,    // 6 months for investors
    ADVISOR_CLIFF: 3 * 30 * 24 * 60 * 60,     // 3 months for advisors
    
    // Token amounts (example with 18 decimals)
    TOKEN_DECIMALS: 18,
    TOTAL_SUPPLY: ethers.utils.parseEther("1000000000"), // 1B tokens
};

class VestingManager {
    constructor(provider, vestingContractAddress, tokenContractAddress) {
        this.provider = provider;
        this.vestingContract = new ethers.Contract(
            vestingContractAddress,
            VESTING_ABI, // ABI would be imported separately
            provider
        );
        this.tokenContract = new ethers.Contract(
            tokenContractAddress,
            TOKEN_ABI, // ERC20 ABI would be imported separately
            provider
        );
    }
    
    /**
     * Deploy the vesting contract
     */
    static async deploy(signer, tokenAddress) {
        console.log("Deploying Token Vesting Contract...");
        
        const VestingFactory = new ethers.ContractFactory(
            VESTING_ABI,
            VESTING_BYTECODE, // Would be compiled bytecode
            signer
        );
        
        const vestingContract = await VestingFactory.deploy(tokenAddress);
        await vestingContract.deployed();
        
        console.log(`Vesting contract deployed at: ${vestingContract.address}`);
        return vestingContract;
    }
    
    /**
     * Set up vesting schedules for different stakeholder groups
     */
    async setupVestingSchedules(signer) {
        const vestingContract = this.vestingContract.connect(signer);
        const currentTime = Math.floor(Date.now() / 1000);
        
        // Team vesting schedules (12 month cliff, 4 year vesting, non-revocable)
        const teamMembers = [
            { address: "0x1234...", amount: ethers.utils.parseEther("5000000") }, // CEO
            { address: "0x5678...", amount: ethers.utils.parseEther("3000000") }, // CTO
            { address: "0x9ABC...", amount: ethers.utils.parseEther("2000000") }, // Lead Dev
        ];
        
        console.log("Creating team vesting schedules...");
        for (const member of teamMembers) {
            const tx = await vestingContract.createVestingSchedule(
                member.address,
                member.amount,
                currentTime, // Start immediately
                VESTING_CONFIG.TEAM_CLIFF,
                VESTING_CONFIG.VESTING_DURATION,
                false // Non-revocable for team
            );
            await tx.wait();
            console.log(`Team vesting created for ${member.address}: ${ethers.utils.formatEther(member.amount)} tokens`);
        }
        
        // Investor vesting schedules (6 month cliff, 4 year vesting, revocable)
        const investors = [
            { address: "0xDEF0...", amount: ethers.utils.parseEther("10000000") }, // Series A Lead
            { address: "0x1357...", amount: ethers.utils.parseEther("7500000") },  // Strategic Investor
            { address: "0x2468...", amount: ethers.utils.parseEther("5000000") },  // Angel Investor
        ];
        
        console.log("Creating investor vesting schedules...");
        for (const investor of investors) {
            const tx = await vestingContract.createVestingSchedule(
                investor.address,
                investor.amount,
                currentTime,
                VESTING_CONFIG.INVESTOR_CLIFF,
                VESTING_CONFIG.VESTING_DURATION,
                true // Revocable for investors in case of disputes
            );
            await tx.wait();
            console.log(`Investor vesting created for ${investor.address}: ${ethers.utils.formatEther(investor.amount)} tokens`);
        }
        
        // Advisor vesting schedules (3 month cliff, 4 year vesting, revocable)
        const advisors = [
            { address: "0x369C...", amount: ethers.utils.parseEther("1000000") }, // Technical Advisor
            { address: "0x47AD...", amount: ethers.utils.parseEther("750000") },  // Marketing Advisor
            { address: "0x58BE...", amount: ethers.utils.parseEther("500000") },  // Legal Advisor
        ];
        
        console.log("Creating advisor vesting schedules...");
        for (const advisor of advisors) {
            const tx = await vestingContract.createVestingSchedule(
                advisor.address,
                advisor.amount,
                currentTime,
                VESTING_CONFIG.ADVISOR_CLIFF,
                VESTING_CONFIG.VESTING_DURATION,
                true // Revocable for advisors
            );
            await tx.wait();
            console.log(`Advisor vesting created for ${advisor.address}: ${ethers.utils.formatEther(advisor.amount)} tokens`);
        }
    }
    
    /**
     * Check vesting status for a beneficiary
     */
    async checkVestingStatus(beneficiaryAddress) {
        const schedule = await this.vestingContract.getVestingSchedule(beneficiaryAddress);
        
        return {
            totalAmount: ethers.utils.formatEther(schedule.totalAmount),
            startTime: new Date(schedule.startTime.toNumber() * 1000),
            cliffDuration: schedule.cliffDuration.toNumber() / (30 * 24 * 60 * 60), // in months
            vestingDuration: schedule.vestingDuration.toNumber() / (30 * 24 * 60 * 60), // in months
            released: ethers.utils.formatEther(schedule.released),
            releasable: ethers.utils.formatEther(schedule.releasable),
            vested: ethers.utils.formatEther(schedule.vested),
            revocable: schedule.revocable,
            revoked: schedule.revoked
        };
    }
    
    /**
     * Release vested tokens for a beneficiary
     */
    async releaseTokens(signer, beneficiaryAddress) {
        const vestingContract = this.vestingContract.connect(signer);
        
        const releasableAmount = await vestingContract.releasableAmount(beneficiaryAddress);
        if (releasableAmount.eq(0)) {
            console.log("No tokens available for release");
            return;
        }
        
        console.log(`Releasing ${ethers.utils.formatEther(releasableAmount)} tokens for ${beneficiaryAddress}`);
        
        const tx = await vestingContract.release(beneficiaryAddress);
        await tx.wait();
        
        console.log("Tokens released successfully!");
    }
    
    /**
     * Get a summary of all vesting schedules
     */
    async getVestingSummary() {
        const beneficiaries = await this.vestingContract.getBeneficiaries();
        const summary = [];
        
        for (const beneficiary of beneficiaries) {
            const status = await this.checkVestingStatus(beneficiary);
            summary.push({
                address: beneficiary,
                ...status
            });
        }
        
        return summary;
    }
    
    /**
     * Calculate monthly vesting schedule for display
     */
    calculateMonthlySchedule(totalAmount, startTime, cliffMonths, vestingMonths) {
        const schedule = [];
        const monthlyAmount = totalAmount / vestingMonths;
        
        for (let month = 0; month < vestingMonths; month++) {
            const date = new Date(startTime);
            date.setMonth(date.getMonth() + month);
            
            let vestedAmount = 0;
            if (month >= cliffMonths) {
                // Linear vesting after cliff
                vestedAmount = ((month + 1 - cliffMonths) / (vestingMonths - cliffMonths)) * totalAmount;
            }
            
            schedule.push({
                month: month + 1,
                date: date,
                monthlyRelease: month >= cliffMonths ? monthlyAmount : 0,
                cumulativeVested: vestedAmount,
                remainingLocked: totalAmount - vestedAmount
            });
        }
        
        return schedule;
    }
}

// Example usage script
async function main() {
    // Initialize provider and signer
    const provider = new ethers.providers.JsonRpcProvider("https://your-rpc-endpoint");
    const signer = new ethers.Wallet("your-private-key", provider);
    
    // Deploy contracts (assume token is already deployed)
    const tokenAddress = "0xYourTokenAddress";
    const vestingContract = await VestingManager.deploy(signer, tokenAddress);
    
    // Initialize vesting manager
    const vestingManager = new VestingManager(
        provider,
        vestingContract.address,
        tokenAddress
    );
    
    // Fund the vesting contract with tokens
    const tokenContract = new ethers.Contract(tokenAddress, TOKEN_ABI, signer);
    const totalVestingAmount = ethers.utils.parseEther("50000000"); // 50M tokens
    
    console.log("Funding vesting contract...");
    const fundTx = await tokenContract.transfer(vestingContract.address, totalVestingAmount);
    await fundTx.wait();
    
    // Set up all vesting schedules
    await vestingManager.setupVestingSchedules(signer);
    
    // Example: Check status for a team member
    const teamMemberAddress = "0x1234...";
    const status = await vestingManager.checkVestingStatus(teamMemberAddress);
    console.log("Team member vesting status:", status);
    
    // Example: Generate monthly schedule for display
    const monthlySchedule = vestingManager.calculateMonthlySchedule(
        5000000, // 5M tokens
        Date.now(),
        12, // 12 month cliff
        48  // 48 month total vesting
    );
    
    console.log("Monthly vesting schedule (first 6 months):");
    monthlySchedule.slice(0, 6).forEach(month => {
        console.log(`Month ${month.month}: Release ${month.monthlyRelease.toLocaleString()} tokens, Total vested: ${month.cumulativeVested.toLocaleString()}`);
    });
}

// Utility function for automated monthly releases (could be run as a cron job)
async function automatedMonthlyRelease() {
    const vestingManager = new VestingManager(/* parameters */);
    const beneficiaries = await vestingManager.vestingContract.getBeneficiaries();
    
    for (const beneficiary of beneficiaries) {
        try {
            const releasableAmount = await vestingManager.vestingContract.releasableAmount(beneficiary);
            if (releasableAmount.gt(0)) {
                await vestingManager.releaseTokens(signer, beneficiary);
                console.log(`Released tokens for ${beneficiary}`);
            }
        } catch (error) {
            console.error(`Failed to release tokens for ${beneficiary}:`, error);
        }
    }
}

module.exports = {
    VestingManager,
    VESTING_CONFIG,
    main,
    automatedMonthlyRelease
};