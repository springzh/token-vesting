const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("TokenVesting", function () {
    let tokenVesting, mockToken, owner, beneficiary1, beneficiary2, beneficiary3, nonOwner;
    const TOTAL_SUPPLY = ethers.parseEther("1000000");
    const VESTING_AMOUNT = ethers.parseEther("100000");
    const SMALL_AMOUNT = ethers.parseEther("1000");
    const CLIFF_DURATION = 365 * 24 * 60 * 60; // 1 year
    const VESTING_DURATION = 4 * 365 * 24 * 60 * 60; // 4 years
    
    beforeEach(async function () {
        [owner, beneficiary1, beneficiary2, beneficiary3, nonOwner] = await ethers.getSigners();
        
        // Deploy MockERC20
        const MockERC20 = await ethers.getContractFactory("MockERC20");
        mockToken = await MockERC20.deploy("Test Token", "TEST", 18, ethers.parseEther("1000000"));
        await mockToken.waitForDeployment();
        
        // Deploy TokenVesting
        const TokenVesting = await ethers.getContractFactory("TokenVesting");
        tokenVesting = await TokenVesting.deploy(await mockToken.getAddress());
        await tokenVesting.waitForDeployment();
        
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
        
        it("Should have zero beneficiaries initially", async function () {
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(0);
        });
        
        it("Should revert if token address is zero", async function () {
            const TokenVesting = await ethers.getContractFactory("TokenVesting");
            await expect(
                TokenVesting.deploy(ethers.ZeroAddress)
            ).to.be.revertedWith("Token address cannot be zero");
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
            
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            expect(schedule.totalAmount).to.equal(VESTING_AMOUNT);
            expect(schedule.startTime).to.equal(startTime);
            expect(schedule.cliffDuration).to.equal(CLIFF_DURATION);
            expect(schedule.vestingDuration).to.equal(VESTING_DURATION);
            expect(schedule.released).to.equal(0);
            expect(schedule.revocable).to.equal(false);
            expect(schedule.revoked).to.equal(false);
        });
        
        it("Should only allow owner to create vesting schedules", async function () {
            const startTime = await time.latest();
            
            await expect(
                tokenVesting.connect(nonOwner).createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Ownable: caller is not the owner");
        });
        
        it("Should reject zero beneficiary address", async function () {
            const startTime = await time.latest();
            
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
        
        it("Should reject zero amount", async function () {
            const startTime = await time.latest();
            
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
        });
        
        it("Should reject zero vesting duration", async function () {
            const startTime = await time.latest();
            
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    0,
                    false
                )
            ).to.be.revertedWith("Vesting duration must be greater than 0");
        });
        
        it("Should reject cliff longer than vesting duration", async function () {
            const startTime = await time.latest();
            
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
        
        it("Should reject duplicate vesting schedule", async function () {
            const startTime = await time.latest();
            
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
            
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    VESTING_AMOUNT,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Vesting schedule already exists");
        });
        
        it("Should reject if insufficient token balance", async function () {
            const startTime = await time.latest();
            const largeAmount = TOTAL_SUPPLY + ethers.parseEther("1");
            
            await expect(
                tokenVesting.createVestingSchedule(
                    beneficiary1.address,
                    largeAmount,
                    startTime,
                    CLIFF_DURATION,
                    VESTING_DURATION,
                    false
                )
            ).to.be.revertedWith("Insufficient token balance");
        });
        
        it("Should increment beneficiary count", async function () {
            const startTime = await time.latest();
            
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(0);
            
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
            
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(1);
            
            await tokenVesting.createVestingSchedule(
                beneficiary2.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
            
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(2);
        });
    });
    
    describe("Token Release", function () {
        let startTime;
        
        beforeEach(async function () {
            startTime = await time.latest();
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
                tokenVesting.connect(beneficiary1)["release()"]()
            ).to.be.revertedWith("No tokens available for release");
        });
        
        it("Should release tokens after cliff", async function () {
            // Fast forward past cliff
            await time.increase(CLIFF_DURATION + 100);
            
            const releasableBefore = await tokenVesting.releasableAmount(beneficiary1.address);
            expect(releasableBefore).to.be.gt(0);
            
            await expect(
                tokenVesting.connect(beneficiary1)["release()"]()
            ).to.emit(tokenVesting, "TokensReleased");
            
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            expect(schedule.released).to.be.closeTo(releasableBefore, ethers.parseEther("0.01"));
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
        
        it("Should allow anyone to release tokens for a beneficiary", async function () {
            await time.increase(CLIFF_DURATION + 100);
            
            const releasableBefore = await tokenVesting.releasableAmount(beneficiary1.address);
            
            await expect(
                tokenVesting.connect(nonOwner)["release(address)"](beneficiary1.address)
            ).to.emit(tokenVesting, "TokensReleased");
            
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            expect(schedule.released).to.be.closeTo(releasableBefore, ethers.parseEther("0.01"));
        });
        
        it("Should revert when releasing for non-existent schedule", async function () {
            await expect(
                tokenVesting.connect(beneficiary2)["release()"]()
            ).to.be.revertedWith("No vesting schedule found");
        });
        
        it("Should handle multiple releases correctly", async function () {
            // Fast forward past cliff
            await time.increase(CLIFF_DURATION + 100);
            
            const firstReleasable = await tokenVesting.releasableAmount(beneficiary1.address);
            await tokenVesting.connect(beneficiary1)["release()"]();
            
            // Fast forward more
            await time.increase(365 * 24 * 60 * 60); // 1 more year
            
            const secondReleasable = await tokenVesting.releasableAmount(beneficiary1.address);
            expect(secondReleasable).to.be.gt(0);
            
            await tokenVesting.connect(beneficiary1)["release()"]();
            
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            expect(schedule.released).to.be.closeTo(firstReleasable + secondReleasable, ethers.parseEther("0.01"));
        });
    });
    
    describe("Vesting Schedule Revocation", function () {
        let startTime;
        
        beforeEach(async function () {
            startTime = await time.latest();
        });
        
        it("Should revoke a revocable vesting schedule", async function () {
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                true // revocable
            );
            
            await expect(
                tokenVesting.revoke(beneficiary1.address)
            ).to.emit(tokenVesting, "VestingScheduleRevoked")
            .withArgs(beneficiary1.address);
            
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            expect(schedule.revoked).to.equal(true);
        });
        
        it("Should not revoke a non-revocable vesting schedule", async function () {
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false // not revocable
            );
            
            await expect(
                tokenVesting.revoke(beneficiary1.address)
            ).to.be.revertedWith("Vesting schedule is not revocable");
        });
        
        it("Should only allow owner to revoke", async function () {
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                true
            );
            
            await expect(
                tokenVesting.connect(nonOwner).revoke(beneficiary1.address)
            ).to.be.revertedWith("Ownable: caller is not the owner");
        });
        
        it("Should release vested tokens upon revocation", async function () {
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                true
            );
            
            // Fast forward past cliff
            await time.increase(CLIFF_DURATION + 100);
            
            const releasableBefore = await tokenVesting.releasableAmount(beneficiary1.address);
            const balanceBefore = await mockToken.balanceOf(beneficiary1.address);
            
            await tokenVesting.revoke(beneficiary1.address);
            
            const balanceAfter = await mockToken.balanceOf(beneficiary1.address);
            expect(balanceAfter - balanceBefore).to.be.closeTo(releasableBefore, ethers.parseEther("0.01"));
        });
        
        it("Should prevent releases after revocation", async function () {
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                true
            );
            
            await tokenVesting.revoke(beneficiary1.address);
            
            await expect(
                tokenVesting.connect(beneficiary1)["release()"]()
            ).to.be.revertedWith("Vesting schedule has been revoked");
        });
    });
    
    describe("Emergency Functions", function () {
        it("Should allow owner to withdraw tokens in emergency", async function () {
            const withdrawAmount = ethers.parseEther("1000");
            const balanceBefore = await mockToken.balanceOf(owner.address);
            
            await tokenVesting.emergencyWithdraw(withdrawAmount);
            
            const balanceAfter = await mockToken.balanceOf(owner.address);
            expect(balanceAfter - balanceBefore).to.equal(withdrawAmount);
        });
        
        it("Should only allow owner to emergency withdraw", async function () {
            const withdrawAmount = ethers.parseEther("1000");
            
            await expect(
                tokenVesting.connect(nonOwner).emergencyWithdraw(withdrawAmount)
            ).to.be.revertedWith("Ownable: caller is not the owner");
        });
    });
    
    describe("View Functions", function () {
        let startTime;
        
        beforeEach(async function () {
            startTime = await time.latest();
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                CLIFF_DURATION,
                VESTING_DURATION,
                false
            );
            await tokenVesting.createVestingSchedule(
                beneficiary2.address,
                SMALL_AMOUNT,
                startTime,
                0, // no cliff
                VESTING_DURATION / 2, // 2 years
                true
            );
        });
        
        it("Should return correct beneficiaries", async function () {
            const beneficiaries = await tokenVesting.getBeneficiaries();
            expect(beneficiaries).to.have.lengthOf(2);
            expect(beneficiaries).to.include(beneficiary1.address);
            expect(beneficiaries).to.include(beneficiary2.address);
        });
        
        it("Should return correct beneficiary count", async function () {
            expect(await tokenVesting.getBeneficiaryCount()).to.equal(2);
        });
        
        it("Should return complete vesting schedule information", async function () {
            const schedule = await tokenVesting.getVestingSchedule(beneficiary1.address);
            
            expect(schedule.totalAmount).to.equal(VESTING_AMOUNT);
            expect(schedule.startTime).to.equal(startTime);
            expect(schedule.cliffDuration).to.equal(CLIFF_DURATION);
            expect(schedule.vestingDuration).to.equal(VESTING_DURATION);
            expect(schedule.released).to.equal(0);
            expect(schedule.revocable).to.equal(false);
            expect(schedule.revoked).to.equal(false);
        });
        
        it("Should return zero amounts for non-existent schedule", async function () {
            const schedule = await tokenVesting.getVestingSchedule(beneficiary3.address);
            expect(schedule.totalAmount).to.equal(0);
        });
    });
    
    describe("Edge Cases", function () {
        it("Should handle vesting with no cliff period", async function () {
            const startTime = await time.latest();
            
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                0, // no cliff
                VESTING_DURATION,
                false
            );
            
            // Should be able to release immediately
            const releasable = await tokenVesting.releasableAmount(beneficiary1.address);
            expect(releasable).to.be.gt(0);
        });
        
        it("Should handle very small vesting amounts", async function () {
            const startTime = await time.latest();
            const tinyAmount = 1; // 1 wei
            
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                tinyAmount,
                startTime,
                0,
                VESTING_DURATION,
                false
            );
            
            await time.increase(VESTING_DURATION);
            const vested = await tokenVesting.vestedAmount(beneficiary1.address);
            expect(vested).to.equal(tinyAmount);
        });
        
        it("Should handle simultaneous releases correctly", async function () {
            const startTime = await time.latest();
            
            // Create schedules for multiple beneficiaries
            await tokenVesting.createVestingSchedule(
                beneficiary1.address,
                VESTING_AMOUNT,
                startTime,
                0,
                VESTING_DURATION,
                false
            );
            
            await tokenVesting.createVestingSchedule(
                beneficiary2.address,
                VESTING_AMOUNT,
                startTime,
                0,
                VESTING_DURATION,
                false
            );
            
            await time.increase(VESTING_DURATION / 2);
            
            // Both should be able to release
            await expect(tokenVesting.connect(beneficiary1)["release()"]()
            ).to.not.be.reverted;
            await expect(tokenVesting.connect(beneficiary2)["release()"]()
            ).to.not.be.reverted;
        });
    });
});