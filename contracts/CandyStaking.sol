// SPDX-License-Identifier: MIT

pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

//CANDY staking contract - users lock CANDY tokens to earn more over time
contract CandyStaking is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    // OPTIMIZATION 1: Custom errors instead of require strings
    error ZeroAmount();
    error InsufficientStakedBalance();
    error CannotPullStaked();

    //Your CANDY token(the one already deployed)
    IERC20 public immutable rewardsToken; //candy is the token you get as reward
    IERC20 public immutable stakingToken; //candy is the token you stake
    //rewardsToken == stakingToken  (same contract address)

    // OPTIMIZATION 2: Pack storage variables to save slots
    //Reward rate: how many candy tokens to reward per second
    uint128 public rewardRate = 0.0001 ether; //about 8.64 CANDY per day, Packd with lastUpdateTime
    uint128 public lastUpdateTime;      //packed with rewardRate
    uint256 public rewardPerTokenStored;//seperate slot for precision
    //when rewards were last updated (a lazy update getting the last update time without wasting gas and calculating up to the latest second how many tokens earned as reward )

    //user tracking
    mapping(address => uint256) public userRewardPerTokenPaid; //how much tokens you have earned so far as an individual on staking
    mapping(address => uint256) public rewards;                //unclaimed reward tokens from stake

    //total staked + individual stakes
    uint256 private _totalStaked; //the private is just for not letting other contracts touch it directly to prevent inheritance, its public
    mapping(address => uint256) private _balances;

    //Events -for frontend to listen to
    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 reward);
    event RewardRateUpdated(uint256 newRate);

    constructor(address _candyTokenAddress, address initialOwner) Ownable(initialOwner) {
        stakingToken = IERC20(_candyTokenAddress);
        rewardsToken = IERC20(_candyTokenAddress);
        lastUpdateTime = uint128(block.timestamp); //casted to uint128
    }

    //View functions to see staking info
    function rewardPerToken() public view returns (uint256) {
        if (_totalStaked == 0) {
            return rewardPerTokenStored;
        }
        return
            rewardPerTokenStored +
            ((block.timestamp - lastUpdateTime) * rewardRate * 1e18) / _totalStaked;
    }

    //how much reward a user has earned but hasn't claimed yet
    function earned(address account) public view returns (uint256) {
        return
            (_balances[account] *
                (rewardPerToken() - userRewardPerTokenPaid[account])) / 1e18 + rewards[account];
    }

    //total candy staked in the contract
    function totalStaked() external view returns (uint256) {
        return _totalStaked;
    }

    //individual stake of a user
    function balanceOf(address account) external view returns (uint256) {
        return _balances[account];
    }

    //USER ACTIONS//
    //stake CANDY tokens to earn more CANDY tokens
    // OPTIMIZATION 4: Replace require with custom errors + unchecked where safe
    function stake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();  // Custom error
        _updateReward(msg.sender);

        // OPTIMIZATION 5: Unchecked arithmetic (overflow impossible due to token supply limits)
        unchecked { //unchecked skips Solidity’s safety checks to save gas, and is safe only when your logic already guarantees correctness.
            _totalStaked += amount;
            _balances[msg.sender] += amount;
        }

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, amount);
    }

    //Unstake CANDY tokens(no lock period yet--users can unstake anytime)
    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        if (_balances[msg.sender] < amount) revert InsufficientStakedBalance();

        _updateReward(msg.sender);

        unchecked { //unchecked skips Solidity’s safety checks to save gas, and is safe only when your logic already guarantees correctness.
            _totalStaked -= amount;
            _balances[msg.sender] -= amount;
        }

        stakingToken.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    //claim earned rewards
    function getReward() external nonReentrant {
        _updateReward(msg.sender);
        uint256 reward = rewards[msg.sender];

        if (reward > 0) {
            rewards[msg.sender] = 0;
            rewardsToken.safeTransfer(msg.sender, reward);
            emit RewardPaid(msg.sender, reward);
        }
    }

    //withdraw + claim rewards in one tx
    function exit() external nonReentrant {
        uint256 stakedAmount = _balances[msg.sender];

        if (stakedAmount > 0) {
            _updateReward(msg.sender);

            unchecked{
                _totalStaked -= stakedAmount;
            }
            _balances[msg.sender] = 0;

            stakingToken.safeTransfer(msg.sender, stakedAmount);
            emit Withdrawn(msg.sender, stakedAmount);
        }

        uint256 reward = rewards[msg.sender];
        if (reward > 0) {
            rewards[msg.sender] = 0;
            rewardsToken.safeTransfer(msg.sender, reward);
            emit RewardPaid(msg.sender, reward);
        }
    }

    //INTERNAL FUNCTION TO UPDATE REWARDS
    function _updateReward(address account) internal {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = uint128(block.timestamp); //cast to uint128

        if (account != address(0)) {
            rewards[account] = earned(account);
            userRewardPerTokenPaid[account] = rewardPerTokenStored;
        }
    }

    //OWNER FUNCTIONS//
    //owner can update reward rate if needed (to control inflation)
    function setRewardRate(uint256 newRate) external onlyOwner {
        _updateReward(address(0)); //update global reward info
        rewardRate = uint128(newRate); //cast to uint128
        emit RewardRateUpdated(newRate);
    }

    //Emergency: pull any stuck tokens(safety)
    function rescueTokens(address token, uint256 amount) external onlyOwner{
        if (token == address(stakingToken)) {
            if (_totalStaked + amount > IERC20(token).balanceOf(address(this))) {
                revert CannotPullStaked();
            } 
        }
        IERC20(token).safeTransfer(owner(), amount);
    }
}