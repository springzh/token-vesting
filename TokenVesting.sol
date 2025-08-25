// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TokenVesting
 * @dev A token vesting contract that releases tokens gradually over time with cliff periods
 * Supports multiple beneficiaries with different vesting schedules
 */
contract TokenVesting is ReentrancyGuard, Ownable {
    IERC20 public immutable token;
    
    struct VestingSchedule {
        uint256 totalAmount;      // Total tokens to be vested
        uint256 startTime;        // Vesting start timestamp
        uint256 cliffDuration;    // Cliff period in seconds
        uint256 vestingDuration;  // Total vesting duration in seconds
        uint256 released;         // Amount already released
        bool revocable;           // Whether the schedule can be revoked
        bool revoked;             // Whether the schedule has been revoked
    }
    
    // Beneficiary address => VestingSchedule
    mapping(address => VestingSchedule) public vestingSchedules;
    
    // Track all beneficiaries
    address[] public beneficiaries;
    
    // Events
    event VestingScheduleCreated(
        address indexed beneficiary,
        uint256 totalAmount,
        uint256 startTime,
        uint256 cliffDuration,
        uint256 vestingDuration
    );
    
    event TokensReleased(address indexed beneficiary, uint256 amount);
    event VestingScheduleRevoked(address indexed beneficiary);
    
    constructor(address _token) {
        require(_token != address(0), "Token address cannot be zero");
        token = IERC20(_token);
    }
    
    /**
     * @dev Creates a vesting schedule for a beneficiary
     * @param beneficiary The address that will receive vested tokens
     * @param totalAmount Total amount of tokens to vest
     * @param startTime When vesting begins (unix timestamp)
     * @param cliffDuration Duration of cliff period in seconds
     * @param vestingDuration Total vesting duration in seconds
     * @param revocable Whether this vesting can be revoked
     */
    function createVestingSchedule(
        address beneficiary,
        uint256 totalAmount,
        uint256 startTime,
        uint256 cliffDuration,
        uint256 vestingDuration,
        bool revocable
    ) external onlyOwner {
        require(beneficiary != address(0), "Beneficiary cannot be zero address");
        require(totalAmount > 0, "Total amount must be greater than 0");
        require(vestingDuration > 0, "Vesting duration must be greater than 0");
        require(cliffDuration <= vestingDuration, "Cliff cannot be longer than vesting duration");
        require(vestingSchedules[beneficiary].totalAmount == 0, "Vesting schedule already exists");
        
        // Ensure contract has enough tokens
        require(token.balanceOf(address(this)) >= totalAmount, "Insufficient token balance");
        
        vestingSchedules[beneficiary] = VestingSchedule({
            totalAmount: totalAmount,
            startTime: startTime,
            cliffDuration: cliffDuration,
            vestingDuration: vestingDuration,
            released: 0,
            revocable: revocable,
            revoked: false
        });
        
        beneficiaries.push(beneficiary);
        
        emit VestingScheduleCreated(
            beneficiary,
            totalAmount,
            startTime,
            cliffDuration,
            vestingDuration
        );
    }
    
    /**
     * @dev Release vested tokens for the caller
     */
    function release() external nonReentrant {
        _release(msg.sender);
    }
    
    /**
     * @dev Release vested tokens for a specific beneficiary (anyone can call)
     * @param beneficiary The address to release tokens for
     */
    function release(address beneficiary) external nonReentrant {
        _release(beneficiary);
    }
    
    /**
     * @dev Internal function to release vested tokens
     * @param beneficiary The address to release tokens for
     */
    function _release(address beneficiary) internal {
        VestingSchedule storage schedule = vestingSchedules[beneficiary];
        require(schedule.totalAmount > 0, "No vesting schedule found");
        require(!schedule.revoked, "Vesting schedule has been revoked");
        
        uint256 releasableAmount = _releasableAmount(beneficiary);
        require(releasableAmount > 0, "No tokens available for release");
        
        schedule.released += releasableAmount;
        
        require(token.transfer(beneficiary, releasableAmount), "Token transfer failed");
        
        emit TokensReleased(beneficiary, releasableAmount);
    }
    
    /**
     * @dev Revoke a vesting schedule (only if revocable)
     * @param beneficiary The address whose vesting to revoke
     */
    function revoke(address beneficiary) external onlyOwner {
        VestingSchedule storage schedule = vestingSchedules[beneficiary];
        require(schedule.totalAmount > 0, "No vesting schedule found");
        require(schedule.revocable, "Vesting schedule is not revocable");
        require(!schedule.revoked, "Vesting schedule already revoked");
        
        // Release any tokens that are already vested
        uint256 releasableAmount = _releasableAmount(beneficiary);
        if (releasableAmount > 0) {
            schedule.released += releasableAmount;
            require(token.transfer(beneficiary, releasableAmount), "Token transfer failed");
            emit TokensReleased(beneficiary, releasableAmount);
        }
        
        schedule.revoked = true;
        emit VestingScheduleRevoked(beneficiary);
    }
    
    /**
     * @dev Calculate the amount of tokens that can be released
     * @param beneficiary The address to check
     * @return The amount of tokens that can be released
     */
    function releasableAmount(address beneficiary) external view returns (uint256) {
        return _releasableAmount(beneficiary);
    }
    
    /**
     * @dev Internal function to calculate releasable amount
     */
    function _releasableAmount(address beneficiary) internal view returns (uint256) {
        return _vestedAmount(beneficiary) - vestingSchedules[beneficiary].released;
    }
    
    /**
     * @dev Calculate the total amount of tokens that have vested
     * @param beneficiary The address to check
     * @return The total vested amount
     */
    function vestedAmount(address beneficiary) external view returns (uint256) {
        return _vestedAmount(beneficiary);
    }
    
    /**
     * @dev Internal function to calculate vested amount
     */
    function _vestedAmount(address beneficiary) internal view returns (uint256) {
        VestingSchedule memory schedule = vestingSchedules[beneficiary];
        
        if (schedule.totalAmount == 0 || schedule.revoked) {
            return schedule.released;
        }
        
        uint256 currentTime = block.timestamp;
        
        // Before cliff period
        if (currentTime < schedule.startTime + schedule.cliffDuration) {
            return 0;
        }
        
        // After vesting period ends
        if (currentTime >= schedule.startTime + schedule.vestingDuration) {
            return schedule.totalAmount;
        }
        
        // During vesting period (linear vesting)
        uint256 timeFromStart = currentTime - schedule.startTime;
        return (schedule.totalAmount * timeFromStart) / schedule.vestingDuration;
    }
    
    /**
     * @dev Get vesting schedule information for a beneficiary
     */
    function getVestingSchedule(address beneficiary) 
        external 
        view 
        returns (
            uint256 totalAmount,
            uint256 startTime,
            uint256 cliffDuration,
            uint256 vestingDuration,
            uint256 released,
            uint256 releasable,
            uint256 vested,
            bool revocable,
            bool revoked
        ) 
    {
        VestingSchedule memory schedule = vestingSchedules[beneficiary];
        return (
            schedule.totalAmount,
            schedule.startTime,
            schedule.cliffDuration,
            schedule.vestingDuration,
            schedule.released,
            _releasableAmount(beneficiary),
            _vestedAmount(beneficiary),
            schedule.revocable,
            schedule.revoked
        );
    }
    
    /**
     * @dev Get all beneficiaries
     */
    function getBeneficiaries() external view returns (address[] memory) {
        return beneficiaries;
    }
    
    /**
     * @dev Get number of beneficiaries
     */
    function getBeneficiaryCount() external view returns (uint256) {
        return beneficiaries.length;
    }
    
    /**
     * @dev Emergency function to withdraw tokens (only owner)
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        require(token.transfer(owner(), amount), "Token transfer failed");
    }
}