const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Vesting Integration Tests", function () {
    let tokenVesting, mockToken, owner, team1, team2, investor1, investor2, advisor1, community1;
    let accounts;
    
    // Test configuration similar to real-world scenario
    const TOKEN_SUPPLY = ethers.parseEther("10000000"); // 10M tokens
    
    const VESTING_CONFIGS = {
        TEAM: {
            cliff: 12 * 30 * 24 * 60 * 60, // 12 months
            duration: 48 * 30 * 24 * 60 * 60, // 48 months
            revocable: false
        },
        INVESTOR: {
            cliff: 6 * 30 * 24 * 60 * 60, // 6 months
            duration: 36 * 30 * 24 * 60 * 60, // 36 months
            revocable: true
        },
        ADVISOR: {
            cliff: 3 * 30 * 24 * 60 * 60, // 3 months
            duration: 24 * 30 * 24 * 60 * 60, // 24 months
            revocable: true
        },
        COMMUNITY: {
            cliff: 0, // No cliff
            duration: 12 * 30 * 24 * 60 * 60, // 12 months
            revocable: false
        }
    };
    
    const ALLOCATIONS = {
        team1: ethers.parseEther("500000"), // 500K tokens
        team2: ethers.parseEther("300000"), // 300K tokens
        investor1: ethers.parseEther("1000000"), // 1M tokens
        investor2: ethers.parseEther("750000"), // 750K tokens
        advisor1: ethers.parseEther("100000"), // 100K tokens
        community1: ethers.parseEther("250000") // 250K tokens
    };
    
    beforeEach(async function () {
        accounts = await ethers.getSigners();
        [owner, team1, team2, investor1, investor2, advisor1, community1] = accounts;
        
        // Deploy MockERC20
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        mockToken = await MockERC20.deploy("Vesting Token", "VEST", 18, ethers.parseEther("10000000"));
        await mockToken.waitForDeployment();
        
        // Deploy TokenVesting
        const TokenVesting = await ethers.getContractFactory("TokenVesting");
        tokenVesting = await TokenVesting.deploy(await mockToken.getAddress());
        await tokenVesting.waitForDeployment();
        
        // Transfer tokens to vesting contract
        await mockToken.transfer(await tokenVesting.getAddress(), TOKEN_SUPPLY);
    });
    
    describe("Complete Vesting Workflow", function () {
        it("Should successfully deploy and setup multiple vesting schedules", async function () {
            const startTime = await time.latest();
            
            // Setup team vesting schedules
            await tokenVesting.createVestingSchedule(
                team1.address,
                ALLOCATIONS.team1,
                startTime,
                VESTING_CONFIGS.TEAM.cliff,
                VESTING_CONFIGS.TEAM.duration,
                VESTING_CONFIGS.TEAM.revocable
            );
            
            await tokenVesting.createVestingSchedule(
                team2.address,
                ALLOCATIONS.team2,
                startTime,
                VESTING_CONFIGS.TEAM.cliff,
                VESTING_CONFIGS.TEAM.duration,
                VESTING_CONFIGS.TEAM.revocable
            );
            
            // Setup investor vesting schedules
            await tokenVesting.createVestingSchedule(
                investor1.address,
                ALLOCATIONS.investor1,
                startTime,
                VESTING_CONFIGS.INVESTOR.cliff,
                VESTING_CONFIGS.INVESTOR.duration,
                VESTING_CONFIGS.INVESTOR.revocable
            );
            
            await tokenVesting.createVestingSchedule(
                investor2.address,
                ALLOCATIONS.investor2,
                startTime,
                VESTING_CONFIGS.INVESTOR.cliff,
                VESTING_CONFIGS.INVESTOR.duration,
                VESTING_CONFIGS.INVESTOR.revocable
            );
            
            // Setup advisor vesting schedule
            await tokenVesting.createVestingSchedule(
                advisor1.address,
                ALLOCATIONS.advisor1,
                startTime,
                VESTING_CONFIGS.ADVISOR.cliff,
                VESTING_CONFIGS.ADVISOR.duration,
                VESTING_CONFIGS.ADVISOR.revocable
            );
            
            // Setup community vesting schedule
            await tokenVesting.createVestingSchedule(
                community1.address,
                ALLOCATIONS.community1,
                startTime,
                VESTING_CONFIGS.COMMUNITY.cliff,
                VESTING_CONFIGS.COMMUNITY.duration,
                VESTING_CONFIGS.COMMUNITY.revocable
            );
            
            // Verify all schedules were created
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(6);
            
            const beneficiaries = await tokenVesting.getBeneficiaries();
            expect(beneficiaries).to.include(team1.address);
            expect(beneficiaries).to.include(investor1.address);
            expect(beneficiaries).to.include(advisor1.address);
            expect(beneficiaries).to.include(community1.address);
        });
        
        it("Should handle different cliff periods correctly", async function () {
            const startTime = await time.latest();
            
            // Create schedules with different cliff periods
            await tokenVesting.createVestingSchedule(
                community1.address, // No cliff
                ALLOCATIONS.community1,
                startTime,
                0,
                VESTING_CONFIGS.COMMUNITY.duration,
                false
            );
            
            await tokenVesting.createVestingSchedule(
                advisor1.address, // 3 month cliff
                ALLOCATIONS.advisor1,
                startTime,
                VESTING_CONFIGS.ADVISOR.cliff,
                VESTING_CONFIGS.ADVISOR.duration,
                true
            );
            
            await tokenVesting.createVestingSchedule(
                team1.address, // 12 month cliff
                ALLOCATIONS.team1,
                startTime,
                VESTING_CONFIGS.TEAM.cliff,
                VESTING_CONFIGS.TEAM.duration,
                false
            );
            
            // Immediately after creation
            expect(await tokenVesting.releasableAmount(community1.address)).to.be.gt(0);
            expect(await tokenVesting.releasableAmount(advisor1.address)).to.equal(0);
            expect(await tokenVesting.releasableAmount(team1.address)).to.equal(0);
            
            // After 3 months
            await time.increase(3 * 30 * 24 * 60 * 60);
            expect(await tokenVesting.releasableAmount(community1.address)).to.be.gt(0);
            expect(await tokenVesting.releasableAmount(advisor1.address)).to.be.gt(0);
            expect(await tokenVesting.releasableAmount(team1.address)).to.equal(0);
            
            // After 12 months
            await time.increase(9 * 30 * 24 * 60 * 60);
            expect(await tokenVesting.releasableAmount(community1.address)).to.be.gt(0);
            expect(await tokenVesting.releasableAmount(advisor1.address)).to.be.gt(0);
            expect(await tokenVesting.releasableAmount(team1.address)).to.be.gt(0);
        });
        
        it("Should simulate realistic vesting release pattern", async function () {
            const startTime = await time.latest();
            
            // Setup a team member with 4-year vesting, 1-year cliff
            await tokenVesting.createVestingSchedule(
                team1.address,
                ALLOCATIONS.team1, // 500K tokens
                startTime,
                VESTING_CONFIGS.TEAM.cliff, // 12 months cliff
                VESTING_CONFIGS.TEAM.duration, // 48 months total
                false
            );
            
            const schedule = await tokenVesting.getVestingSchedule(team1.address);
            const balancesBefore = [];
            const releasableAmounts = [];
            
            // Track releases over time
            const timePoints = [
                { months: 12, description: "After cliff (12 months)" },
                { months: 18, description: "18 months" },
                { months: 24, description: "24 months" },
                { months: 36, description: "36 months" },
                { months: 48, description: "Full vesting (48 months)" }
            ];
            
            let lastTime = 0;
            for (const point of timePoints) {
                const timeToAdvance = (point.months - lastTime) * 30 * 24 * 60 * 60;
                await time.increase(timeToAdvance);
                
                const releasable = await tokenVesting.releasableAmount(team1.address);
                const balanceBefore = await mockToken.balanceOf(team1.address);
                
                if (releasable > 0) {
                    await tokenVesting.connect(team1)["release()"]();
                    const balanceAfter = await mockToken.balanceOf(team1.address);
                    
                    console.log(`${point.description}: Released ${ethers.formatEther(releasable)} tokens`);
                    expect(balanceAfter - balanceBefore).to.be.closeTo(releasable, ethers.parseEther("0.01"));
                }
                
                lastTime = point.months;
            }
            
            // After full vesting period, all tokens should be releasable
            const finalSchedule = await tokenVesting.getVestingSchedule(team1.address);
            expect(finalSchedule.released).to.be.closeTo(ALLOCATIONS.team1, ethers.parseEther("1")); // Within 1 token due to rounding
        });
        
        it("Should handle mass token releases efficiently", async function () {
            const startTime = await time.latest();
            const beneficiaries = [team1, team2, investor1, investor2, advisor1, community1];
            
            // Create vesting schedules for all beneficiaries
            for (let i = 0; i < beneficiaries.length; i++) {
                const beneficiary = beneficiaries[i];
                const allocation = Object.values(ALLOCATIONS)[i];
                
                await tokenVesting.createVestingSchedule(
                    beneficiary.address,
                    allocation,
                    startTime,
                    0, // No cliff for quick testing
                    12 * 30 * 24 * 60 * 60, // 12 months
                    false
                );
            }
            
            // Fast forward 6 months
            await time.increase(6 * 30 * 24 * 60 * 60);
            
            // All beneficiaries should be able to release tokens
            const releasePromises = beneficiaries.map(async (beneficiary) => {
                const releasable = await tokenVesting.releasableAmount(beneficiary.address);
                if (releasable > 0) {
                    return tokenVesting.connect(beneficiary)["release()"]();
                }
            });
            
            await Promise.all(releasePromises);
            
            // Verify all releases were successful
            for (const beneficiary of beneficiaries) {
                const balance = await mockToken.balanceOf(beneficiary.address);
                expect(balance).to.be.gt(0);
            }
        });
        
        it("Should handle revocation scenarios correctly", async function () {
            const startTime = await time.latest();
            
            // Create revocable schedule for investor
            await tokenVesting.createVestingSchedule(
                investor1.address,
                ALLOCATIONS.investor1,
                startTime,
                VESTING_CONFIGS.INVESTOR.cliff,
                VESTING_CONFIGS.INVESTOR.duration,
                true // revocable
            );
            
            // Create non-revocable schedule for team member
            await tokenVesting.createVestingSchedule(
                team1.address,
                ALLOCATIONS.team1,
                startTime,
                VESTING_CONFIGS.TEAM.cliff,
                VESTING_CONFIGS.TEAM.duration,
                false // not revocable
            );
            
            // Fast forward past cliff periods
            await time.increase(VESTING_CONFIGS.TEAM.cliff + 100);
            
            // Investor should have some vested tokens
            const investorReleasable = await tokenVesting.releasableAmount(investor1.address);
            expect(investorReleasable).to.be.gt(0);
            
            // Revoke investor's schedule
            await expect(tokenVesting.revoke(investor1.address))
                .to.emit(tokenVesting, "VestingScheduleRevoked")
                .withArgs(investor1.address);
            
            // Investor should have received their vested tokens
            const investorBalance = await mockToken.balanceOf(investor1.address);
            expect(investorBalance).to.be.closeTo(investorReleasable, ethers.parseEther("0.1"));
            
            // Cannot revoke team member's schedule
            await expect(tokenVesting.revoke(team1.address))
                .to.be.revertedWith("Vesting schedule is not revocable");
            
            // Team member should still be able to release
            await expect(tokenVesting.connect(team1)["release()"]()
            ).to.not.be.reverted;
        });
        
        it("Should maintain correct token accounting throughout lifecycle", async function () {
            const startTime = await time.latest();
            const totalAllocated = Object.values(ALLOCATIONS).reduce(
                (sum, allocation) => sum + allocation, 
                0n
            );
            
            // Create all vesting schedules
            const beneficiaryAddresses = [team1, team2, investor1, investor2, advisor1, community1];
            const allocations = Object.values(ALLOCATIONS);
            
            for (let i = 0; i < beneficiaryAddresses.length; i++) {
                await tokenVesting.createVestingSchedule(
                    beneficiaryAddresses[i].address,
                    allocations[i],
                    startTime,
                    0, // No cliff for testing
                    24 * 30 * 24 * 60 * 60, // 24 months
                    false
                );
            }
            
            // Track token distribution over time
            const vestingContractInitialBalance = await mockToken.balanceOf(await tokenVesting.getAddress());
            
            // Fast forward and release tokens periodically
            for (let month = 6; month <= 24; month += 6) {
                await time.increase(6 * 30 * 24 * 60 * 60);
                
                // Release tokens for all beneficiaries
                for (const beneficiary of beneficiaryAddresses) {
                    const releasable = await tokenVesting.releasableAmount(beneficiary.address);
                    if (releasable > 0) {
                        await tokenVesting.connect(beneficiary)["release()"]();
                    }
                }
                
                // Verify token conservation
                let totalReleased = 0n;
                for (const beneficiary of beneficiaryAddresses) {
                    const balance = await mockToken.balanceOf(beneficiary.address);
                    totalReleased += balance;
                }
                
                const vestingContractBalance = await mockToken.balanceOf(await tokenVesting.getAddress());
                const totalTokens = totalReleased + vestingContractBalance;
                
                expect(totalTokens).to.be.closeTo(
                    vestingContractInitialBalance, 
                    ethers.parseEther("1") // Allow for small rounding errors
                );
            }
            
            // After full vesting, most tokens should be distributed
            let finalTotalReleased = 0n;
            for (const beneficiary of beneficiaryAddresses) {
                const balance = await mockToken.balanceOf(beneficiary.address);
                finalTotalReleased += balance;
            }
            
            expect(finalTotalReleased).to.be.closeTo(totalAllocated, ethers.parseEther("6")); // Small rounding allowance
        });
    });
    
    describe("Error Recovery and Edge Cases", function () {
        it("Should handle contract interactions when paused or in emergency state", async function () {
            const startTime = await time.latest();
            
            await tokenVesting.createVestingSchedule(
                team1.address,
                ALLOCATIONS.team1,
                startTime,
                0,
                12 * 30 * 24 * 60 * 60,
                false
            );
            
            // Fast forward to make tokens releasable
            await time.increase(6 * 30 * 24 * 60 * 60);
            
            // Normal release should work
            await expect(tokenVesting.connect(team1)["release()"]()
            ).to.not.be.reverted;
            
            // Emergency withdrawal by owner should work
            const emergencyAmount = ethers.parseEther("1000");
            await expect(tokenVesting.emergencyWithdraw(emergencyAmount)).to.not.be.reverted;
        });
        
        it("Should handle ownership transfer scenarios", async function () {
            const startTime = await time.latest();
            const newOwner = accounts[7];
            
            // Create initial schedule
            await tokenVesting.createVestingSchedule(
                team1.address,
                ALLOCATIONS.team1,
                startTime,
                0,
                12 * 30 * 24 * 60 * 60,
                true
            );
            
            // Transfer ownership
            await tokenVesting.transferOwnership(newOwner.address);
            
            // Old owner should not be able to create schedules
            await expect(
                tokenVesting.createVestingSchedule(
                    team2.address,
                    ALLOCATIONS.team2,
                    startTime,
                    0,
                    12 * 30 * 24 * 60 * 60,
                    false
                )
            ).to.be.revertedWith("Ownable: caller is not the owner");
            
            // New owner should be able to create schedules
            await expect(
                tokenVesting.connect(newOwner).createVestingSchedule(
                    team2.address,
                    ALLOCATIONS.team2,
                    startTime,
                    0,
                    12 * 30 * 24 * 60 * 60,
                    false
                )
            ).to.not.be.reverted;
            
            // New owner should be able to revoke
            await expect(
                tokenVesting.connect(newOwner).revoke(team1.address)
            ).to.not.be.reverted;
        });
    });
});