// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockERC20
 * @dev A mock ERC20 token contract for testing token vesting functionality
 * This contract provides additional minting capabilities for testing purposes
 */
contract MockERC20 is ERC20, Ownable {
    uint8 private _decimals;
    
    /**
     * @dev Constructor that sets the token name, symbol, decimals, and initial supply
     * @param name The name of the token
     * @param symbol The symbol of the token
     * @param decimals_ The number of decimals for the token
     * @param initialSupply The initial supply of tokens (will be minted to deployer)
     */
    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply
    ) ERC20(name, symbol) {
        _decimals = decimals_;
        _mint(msg.sender, initialSupply * 10**decimals_);
    }
    
    /**
     * @dev Returns the number of decimals used to get its user representation
     */
    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }
    
    /**
     * @dev Mints new tokens to a specified address
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint (in token units, not wei)
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
    
    /**
     * @dev Burns tokens from the caller's account
     * @param amount The amount of tokens to burn (in token units, not wei)
     */
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
    
    /**
     * @dev Burns tokens from a specified account (requires approval)
     * @param from The address to burn tokens from
     * @param amount The amount of tokens to burn (in token units, not wei)
     */
    function burnFrom(address from, uint256 amount) external {
        uint256 currentAllowance = allowance(from, msg.sender);
        require(currentAllowance >= amount, "ERC20: burn amount exceeds allowance");
        
        _approve(from, msg.sender, currentAllowance - amount);
        _burn(from, amount);
    }
    
    /**
     * @dev Batch transfer to multiple addresses
     * @param recipients Array of recipient addresses
     * @param amounts Array of amounts to transfer to each recipient
     */
    function batchTransfer(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external {
        require(recipients.length == amounts.length, "MockERC20: arrays length mismatch");
        require(recipients.length > 0, "MockERC20: empty arrays");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            transfer(recipients[i], amounts[i]);
        }
    }
    
    /**
     * @dev Airdrop tokens to multiple addresses with the same amount
     * @param recipients Array of recipient addresses
     * @param amount Amount to send to each recipient
     */
    function airdrop(address[] calldata recipients, uint256 amount) external onlyOwner {
        require(recipients.length > 0, "MockERC20: empty recipients array");
        require(amount > 0, "MockERC20: amount must be greater than 0");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            _mint(recipients[i], amount);
        }
    }
    
    /**
     * @dev Set allowance for multiple spenders at once
     * @param spenders Array of spender addresses
     * @param amounts Array of allowance amounts
     */
    function batchApprove(
        address[] calldata spenders,
        uint256[] calldata amounts
    ) external {
        require(spenders.length == amounts.length, "MockERC20: arrays length mismatch");
        require(spenders.length > 0, "MockERC20: empty arrays");
        
        for (uint256 i = 0; i < spenders.length; i++) {
            approve(spenders[i], amounts[i]);
        }
    }
    
    /**
     * @dev Emergency function to recover any ERC20 tokens sent to this contract
     * @param token The ERC20 token contract address
     * @param to The address to send the tokens to
     * @param amount The amount of tokens to recover
     */
    function recoverERC20(
        address token,
        address to,
        uint256 amount
    ) external onlyOwner {
        require(token != address(this), "MockERC20: cannot recover own tokens");
        IERC20(token).transfer(to, amount);
    }
    
    /**
     * @dev Get token information in a single call
     * @return name_ Token name
     * @return symbol_ Token symbol
     * @return decimals_ Token decimals
     * @return totalSupply_ Token total supply
     */
    function getTokenInfo() 
        external 
        view 
        returns (
            string memory name_,
            string memory symbol_,
            uint8 decimals_,
            uint256 totalSupply_
        ) 
    {
        return (name(), symbol(), decimals(), totalSupply());
    }
    
    /**
     * @dev Check if an address has a minimum balance
     * @param account The address to check
     * @param minBalance The minimum balance required
     * @return Whether the account has at least the minimum balance
     */
    function hasMinimumBalance(address account, uint256 minBalance) 
        external 
        view 
        returns (bool) 
    {
        return balanceOf(account) >= minBalance;
    }
    
    /**
     * @dev Get balances for multiple addresses
     * @param accounts Array of addresses to check
     * @return balances Array of balances corresponding to the accounts
     */
    function getBalances(address[] calldata accounts) 
        external 
        view 
        returns (uint256[] memory balances) 
    {
        balances = new uint256[](accounts.length);
        for (uint256 i = 0; i < accounts.length; i++) {
            balances[i] = balanceOf(accounts[i]);
        }
    }
}