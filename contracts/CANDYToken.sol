// SPDX-License-Identifier: MIT
// This line tells people they are allowed to use this code.

pragma solidity ^0.8.20;
// This says: "I want to use Solidity version 0.8.20 or higher"
// Think of it like telling the computer which language version you speak.

//we need 4 magicbooks from OpenZeppelin
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";// This brings in a pre-made ERC20 token blueprint from OpenZeppelin.
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol"; //permit extension
import "@openzeppelin/contracts/utils/Pausable.sol"; //pausable function                 // ← NEW: Big red pause button
import "@openzeppelin/contracts/access/Ownable.sol";    //only me is in charge of the superpowers

contract CANDYToken is ERC20, ERC20Permit, Pausable, Ownable {
    // // Now our candy jar has 4 superpowers:
    // - ERC20 → normal candies 
    // - ERC20Permit → magic permission paper
    // - Pausable → pause button 
    // - Ownable → only the boss (you) can press special buttons

    // OPTIMIZATION 1: Custom errors instead of require strings (saves ~50 gas per revert)
    error ZeroAddress();
    error AlreadyBlacklisted();
    error SenderBlacklisted();
    error RecipientBlacklisted();

    mapping(address => bool) private _blacklisted; // This is our "NO NO List" — like a list of kids who broke the rules

    constructor() 
        ERC20("Candy Token", "CANDY")
        ERC20Permit("Candy Token")
        Pausable()
        Ownable(msg.sender)
    {
        // The constructor runs ONE TIME when we deploy the contract.
        // It's like setting up the token factory the first time.

        // _mint(...) makes new tokens.
        // msg.sender = the person who deployed the contract.
        // 1_000_000 = one million tokens.
        // 10 ** decimals() = add the token's decimal places (like cents to dollars).
        
        // So this line gives the deployer 1,000,000 CANDY tokens.
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }
    //pause button(only owner can press it)
    function pause() public onlyOwner {
        _pause(); //no one can move candies when paused
    }

    function unpause() public onlyOwner {
        _unpause(); //everyone can move candies again
    }

    //as for magic permit paper, no extra code is needed here since it works automatically
    //blacklist functions (NO NO list)
    function addToBlacklist(address badKid) public onlyOwner { //badkid represents the naughty kid's address
        // CHANGED: Custom errors instead of require strings
        if (badKid == address(0)) revert ZeroAddress();
        if (_blacklisted[badKid]) revert AlreadyBlacklisted();
        //_blacklisted[badKid](checks if the address is blacklisted)
        //require(!-not blacklisted before adding to blacklist but revert the transaction and save gas if already blacklisted)
        _blacklisted[badKid] = true;
    }

    function removeFromBlacklist(address goodAgainKid) public onlyOwner {
        _blacklisted[goodAgainKid] = false;
    }

    function isBlacklisted(address kid) public view returns (bool) {
        return _blacklisted[kid];
    }

    //very important transfer function with all superpowers combined
    // We tell the candy jar: "Before anyone moves candies, check these rules!"
    function _update(address from, address to, uint256 value)
        internal        // Only our candy jar can call this (not strangers)
        override(ERC20) // We are "upgrading" the normal ERC20 rule with our own super rules
        whenNotPaused   // If the big red PAUSE button is pressed → STOP everything!
    {
        // CHANGED: Custom errors instead of require strings
        if (_blacklisted[from]) revert SenderBlacklisted();
        if (_blacklisted[to]) revert RecipientBlacklisted();
        
        // Let ERC20 do the actual transfer
        super._update(from, to, value);
        // ↑ This line says: "Mom (ERC20), please do your normal job now"
    }
}