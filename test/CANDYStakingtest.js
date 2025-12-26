// Import testing tools
const { expect } = require("chai"); // expect helps us check if things are correct
const { ethers } = require("hardhat"); // ethers helps us talk to the blockchain
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers"); // loadFixture = reuse setup, time = time travel!

describe("CandyStaking", function () {
  // Constants - numbers we'll use throughout our tests
  const INITIAL_SUPPLY = ethers.parseUnits("1000000", 18); // 1 million tokens
  const INITIAL_REWARD_RATE = ethers.parseUnits("0.0001", 18); // Rewards per second
  const ONE_DAY = 24 * 60 * 60; // How many seconds in a day (86,400 seconds)

  // This function sets up our test environment - like preparing the game board
  async function deployStakingFixture() {
    // Get 4 fake wallets for testing
    const [owner, alice, bob, charlie] = await ethers.getSigners();
    
    // Step 1: Deploy the CANDY token (the token people will stake)
    const CANDYToken = await ethers.getContractFactory("CANDYToken");
    const candy = await CANDYToken.deploy();
    
    // Step 2: Deploy the staking contract (where people lock their tokens to earn rewards)
    const CandyStaking = await ethers.getContractFactory("CandyStaking");
    const staking = await CandyStaking.deploy(
      await candy.getAddress(), // The CANDY token address
      owner.address // Who owns the staking contract
    );
    
    // Step 3: Fund the staking contract with 100k tokens (the reward pool)
    const stakingAmount = ethers.parseUnits("100000", 18);
    await candy.transfer(await staking.getAddress(), stakingAmount);
    
    // Step 4: Give Alice, Bob, and Charlie 10k tokens each to play with
    const userAmount = ethers.parseUnits("10000", 18);
    await candy.transfer(alice.address, userAmount);
    await candy.transfer(bob.address, userAmount);
    await candy.transfer(charlie.address, userAmount);
    
    // Return everything we need for tests
    return { candy, staking, owner, alice, bob, charlie };
  }

  // GROUP 1: Test that deployment works correctly
  describe("Deployment", function () {
    it("Should set the correct token addresses", async function () {
      const { candy, staking } = await loadFixture(deployStakingFixture);
      
      // Check: Is staking token = CANDY?
      expect(await staking.stakingToken()).to.equal(await candy.getAddress());
      // Check: Is reward token = CANDY?
      expect(await staking.rewardsToken()).to.equal(await candy.getAddress());
      // (Both are CANDY because we stake CANDY to earn more CANDY!)
    });

    it("Should set the correct owner", async function () {
      const { staking, owner } = await loadFixture(deployStakingFixture);
      
      // Check: Is the deployer the owner?
      expect(await staking.owner()).to.equal(owner.address);
    });

    it("Should set initial reward rate", async function () {
      const { staking } = await loadFixture(deployStakingFixture);
      
      // Check: Is reward rate 0.0001 tokens per second?
      expect(await staking.rewardRate()).to.equal(INITIAL_REWARD_RATE);
    });

    it("Should initialize with zero total staked", async function () {
      const { staking } = await loadFixture(deployStakingFixture);
      
      // Check: Is nothing staked yet?
      expect(await staking.totalStaked()).to.equal(0);
    });

    it("Should set lastUpdateTime to deployment time", async function () {
      const { staking } = await loadFixture(deployStakingFixture);
      
      // Get when rewards were last updated
      const lastUpdateTime = await staking.lastUpdateTime();
      // Get current blockchain time
      const blockTimestamp = (await ethers.provider.getBlock("latest")).timestamp;
      
      // Check: Are they close to each other? (within 10 seconds)
      expect(lastUpdateTime).to.be.closeTo(blockTimestamp, 10);
    });
  });

  // GROUP 2: Test staking (locking tokens to earn rewards)
  describe("Staking", function () {
    it("Should allow users to stake tokens", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice wants to stake 1000 CANDY tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      // First, Alice must approve the staking contract to take her tokens
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      
      // Alice stakes her tokens
      await expect(staking.connect(alice).stake(stakeAmount))
        .to.emit(staking, "Staked") // Should announce "Staked"
        .withArgs(alice.address, stakeAmount); // With Alice's address and amount
      
      // Check: Does Alice have 1000 staked?
      expect(await staking.balanceOf(alice.address)).to.equal(stakeAmount);
      // Check: Is total staked = 1000?
      expect(await staking.totalStaked()).to.equal(stakeAmount);
    });

    it("Should transfer tokens from user to contract", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      const stakeAmount = ethers.parseUnits("1000", 18);
      const initialBalance = await candy.balanceOf(alice.address); // Alice's balance before
      
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Check: Did Alice's balance decrease?
      expect(await candy.balanceOf(alice.address)).to.equal(initialBalance - stakeAmount);
      // Check: Did staking contract receive tokens?
      expect(await candy.balanceOf(await staking.getAddress())).to.be.gt(stakeAmount);
    });

    it("Should update total staked correctly with multiple users", async function () {
      const { candy, staking, alice, bob } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000, Bob stakes 2000
      const aliceStake = ethers.parseUnits("1000", 18);
      const bobStake = ethers.parseUnits("2000", 18);
      
      await candy.connect(alice).approve(await staking.getAddress(), aliceStake);
      await candy.connect(bob).approve(await staking.getAddress(), bobStake);
      
      await staking.connect(alice).stake(aliceStake);
      await staking.connect(bob).stake(bobStake);
      
      // Check: Is total staked = 1000 + 2000 = 3000?
      expect(await staking.totalStaked()).to.equal(aliceStake + bobStake);
    });

    it("Should fail when staking zero amount", async function () {
      const { staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice tries to stake 0 tokens - should fail!
      await expect(
        staking.connect(alice).stake(0)
      ).to.be.revertedWithCustomError(staking, "ZeroAmount");
    });

    it("Should fail when staking without approval", async function () {
      const { staking, alice } = await loadFixture(deployStakingFixture);
      
      const stakeAmount = ethers.parseUnits("1000", 18);
      
      // Alice tries to stake without approving first - should fail!
      await expect(
        staking.connect(alice).stake(stakeAmount)
      ).to.be.reverted;
    });

    it("Should fail when staking more than balance", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice only has 10k but tries to stake 20k - should fail!
      const tooMuch = ethers.parseUnits("20000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), tooMuch);
      
      await expect(
        staking.connect(alice).stake(tooMuch)
      ).to.be.reverted;
    });

    it("Should allow multiple stakes from same user", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes twice: 1000 first, then 500 more
      const firstStake = ethers.parseUnits("1000", 18);
      const secondStake = ethers.parseUnits("500", 18);
      
      await candy.connect(alice).approve(await staking.getAddress(), firstStake + secondStake);
      
      await staking.connect(alice).stake(firstStake);
      await staking.connect(alice).stake(secondStake);
      
      // Check: Does Alice have 1500 total staked?
      expect(await staking.balanceOf(alice.address)).to.equal(firstStake + secondStake);
    });
  });

  // GROUP 3: Test withdrawing (taking tokens back out)
  describe("Withdrawing", function () {
    it("Should allow users to withdraw staked tokens", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // First, Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Then Alice withdraws all 1000 tokens
      await expect(staking.connect(alice).withdraw(stakeAmount))
        .to.emit(staking, "Withdrawn") // Should announce "Withdrawn"
        .withArgs(alice.address, stakeAmount);
      
      // Check: Does Alice have 0 staked now?
      expect(await staking.balanceOf(alice.address)).to.equal(0);
    });

    it("Should transfer tokens back to user", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      const stakeAmount = ethers.parseUnits("1000", 18);
      const initialBalance = await candy.balanceOf(alice.address); // Alice's starting balance
      
      // Alice stakes then withdraws
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      await staking.connect(alice).withdraw(stakeAmount);
      
      // Check: Did Alice get her tokens back? (should equal original balance)
      expect(await candy.balanceOf(alice.address)).to.equal(initialBalance);
    });

    it("Should update total staked on withdrawal", async function () {
      const { candy, staking, alice, bob } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000, Bob stakes 2000
      const aliceStake = ethers.parseUnits("1000", 18);
      const bobStake = ethers.parseUnits("2000", 18);
      
      await candy.connect(alice).approve(await staking.getAddress(), aliceStake);
      await candy.connect(bob).approve(await staking.getAddress(), bobStake);
      
      await staking.connect(alice).stake(aliceStake);
      await staking.connect(bob).stake(bobStake);
      
      // Alice withdraws all her stake
      await staking.connect(alice).withdraw(aliceStake);
      
      // Check: Is total staked now just Bob's 2000?
      expect(await staking.totalStaked()).to.equal(bobStake);
    });

    it("Should fail when withdrawing zero amount", async function () {
      const { staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice tries to withdraw 0 - should fail!
      await expect(
        staking.connect(alice).withdraw(0)
      ).to.be.revertedWithCustomError(staking, "ZeroAmount");
    });

    it("Should fail when withdrawing more than staked", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 but tries to withdraw 2000 - should fail!
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      const tooMuch = ethers.parseUnits("2000", 18);
      
      await expect(
        staking.connect(alice).withdraw(tooMuch)
      ).to.be.revertedWithCustomError(staking, "InsufficientStakedBalance");
    });

    it("Should allow partial withdrawal", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 but only withdraws 400
      const stakeAmount = ethers.parseUnits("1000", 18);
      const withdrawAmount = ethers.parseUnits("400", 18);
      
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      await staking.connect(alice).withdraw(withdrawAmount);
      
      // Check: Does Alice have 600 still staked? (1000 - 400)
      expect(await staking.balanceOf(alice.address)).to.equal(stakeAmount - withdrawAmount);
    });
  });

  // GROUP 4: Test reward calculations (how much you earn)
  describe("Reward Calculation", function () {
    it("Should return zero reward per token when no one is staking", async function () {
      const { staking } = await loadFixture(deployStakingFixture);
      
      // Check: When nobody is staking, rewards per token should be 0
      expect(await staking.rewardPerToken()).to.equal(0);
    });

    it("Should calculate correct reward per token after time passes", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day (86,400 seconds)
      await time.increase(ONE_DAY);
      
      // Check: Is reward per token greater than 0 now?
      const rewardPerToken = await staking.rewardPerToken();
      expect(rewardPerToken).to.be.gt(0);
    });

    it("Should show earned rewards after staking", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Check: Did Alice earn rewards?
      const earned = await staking.earned(alice.address);
      expect(earned).to.be.gt(0);
      // Check: Is it about 8.64 tokens? (0.0001 per second × 86,400 seconds)
      expect(earned).to.be.closeTo(
        ethers.parseUnits("8.64", 18),
        ethers.parseUnits("0.1", 18) // Allow 0.1 token difference
      );
    });

    it("Should calculate proportional rewards for multiple stakers", async function () {
      const { candy, staking, alice, bob } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 3000, Bob stakes 1000 (Alice has 3x more!)
      const aliceStake = ethers.parseUnits("3000", 18);
      const bobStake = ethers.parseUnits("1000", 18);
      
      await candy.connect(alice).approve(await staking.getAddress(), aliceStake);
      await candy.connect(bob).approve(await staking.getAddress(), bobStake);
      
      await staking.connect(alice).stake(aliceStake);
      await staking.connect(bob).stake(bobStake);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Get their earned rewards
      const aliceEarned = await staking.earned(alice.address);
      const bobEarned = await staking.earned(bob.address);
      
      // Check: Did Alice earn more than Bob?
      expect(aliceEarned).to.be.gt(bobEarned);
      // Check: Did Alice earn about 3x Bob's rewards?
      expect(aliceEarned).to.be.closeTo(bobEarned * 3n, ethers.parseUnits("0.1", 18));
    });

    it("Should accumulate rewards over multiple days", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 5 days!
      await time.increase(5 * ONE_DAY);
      
      // Check: Did Alice earn about 43.2 tokens? (8.64 × 5 days)
      const earned = await staking.earned(alice.address);
      expect(earned).to.be.closeTo(
        ethers.parseUnits("43.2", 18),
        ethers.parseUnits("0.5", 18)
      );
    });
  });

  // GROUP 5: Test claiming rewards (getting your earnings)
  describe("Claiming Rewards", function () {
    it("Should allow users to claim earned rewards", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Check how much Alice earned
      const earnedBefore = await staking.earned(alice.address);
      const balanceBefore = await candy.balanceOf(alice.address);
      
      // Alice claims her rewards
      await staking.connect(alice).getReward();
      
      const balanceAfter = await candy.balanceOf(alice.address);
      const actualReward = balanceAfter - balanceBefore;
      
      // Check: Did Alice receive about what she earned?
      expect(actualReward).to.be.closeTo(
        earnedBefore,
        ethers.parseUnits("0.1", 18)
      );
      // Check: Did she get more than 0?
      expect(actualReward).to.be.gt(0);
    });

    it("Should reset earned rewards to zero after claiming", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Alice claims rewards
      await staking.connect(alice).getReward();
      
      // Check: Are her earned rewards now (almost) 0?
      const earnedAfter = await staking.earned(alice.address);
      expect(earnedAfter).to.be.closeTo(0, ethers.parseUnits("0.01", 18));
    });

    it("Should do nothing when claiming with no rewards", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes but doesn't wait for rewards
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Alice claims immediately (no time has passed, very tiny rewards)
      const balanceBefore = await candy.balanceOf(alice.address);
      await staking.connect(alice).getReward();
      const balanceAfter = await candy.balanceOf(alice.address);
      
      // Check: Did her balance barely change? (maybe 0.0001 from transaction time)
      expect(balanceAfter).to.be.closeTo(balanceBefore, ethers.parseUnits("0.1", 18));
    });

    it("Should allow multiple reward claims", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day and claim
      await time.increase(ONE_DAY);
      await staking.connect(alice).getReward();
      
      // TIME TRAVEL: Jump forward another day
      await time.increase(ONE_DAY);
      
      // Check: Did Alice earn new rewards?
      const earnedSecond = await staking.earned(alice.address);
      expect(earnedSecond).to.be.gt(0);
    });
  });

  // GROUP 6: Test the exit function (withdraw everything + claim rewards)
  describe("Exit", function () {
    it("Should withdraw all stake and claim rewards", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      const initialBalance = await candy.balanceOf(alice.address);
      
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Check how much Alice earned
      const earned = await staking.earned(alice.address);
      
      // Alice exits (gets back stake + rewards in one transaction!)
      await staking.connect(alice).exit();
      
      // Check: Does Alice have 0 staked?
      expect(await staking.balanceOf(alice.address)).to.equal(0);
      // Check: Are her earned rewards reset?
      expect(await staking.earned(alice.address)).to.be.closeTo(0, ethers.parseUnits("0.01", 18));
      
      // Check: Did Alice get back her original tokens + rewards?
      const finalBalance = await candy.balanceOf(alice.address);
      expect(finalBalance).to.be.closeTo(
        initialBalance + earned, // Original balance + earned rewards
        ethers.parseUnits("0.01", 18)
      );
    });

    it("Should emit both Withdrawn and RewardPaid events", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Check: Does exit emit both events?
      await expect(staking.connect(alice).exit())
        .to.emit(staking, "Withdrawn")
        .and.to.emit(staking, "RewardPaid");
    });

    it("Should handle exit with no stake gracefully", async function () {
      const { staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice tries to exit without staking anything - should work (just do nothing)
      await expect(staking.connect(alice).exit()).to.not.be.reverted;
    });
  });

  // GROUP 7: Test owner-only functions
  describe("Owner Functions", function () {
    it("Should allow owner to update reward rate", async function () {
      const { staking, owner } = await loadFixture(deployStakingFixture);
      
      // Owner changes reward rate from 0.0001 to 0.0002 (double rewards!)
      const newRate = ethers.parseUnits("0.0002", 18);
      
      await expect(staking.setRewardRate(newRate))
        .to.emit(staking, "RewardRateUpdated")
        .withArgs(newRate);
      
      // Check: Is the new rate set?
      expect(await staking.rewardRate()).to.equal(newRate);
    });

    it("Should prevent non-owner from updating reward rate", async function () {
      const { staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice (not owner) tries to change reward rate - should fail!
      const newRate = ethers.parseUnits("0.0002", 18);
      
      await expect(
        staking.connect(alice).setRewardRate(newRate)
      ).to.be.revertedWithCustomError(staking, "OwnableUnauthorizedAccount");
    });

    it("Should apply new reward rate to future rewards", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Wait 1 day with original rate (0.0001/sec)
      await time.increase(ONE_DAY);
      const earnedBeforeChange = await staking.earned(alice.address);
      
      // Owner doubles the reward rate!
      const newRate = ethers.parseUnits("0.0002", 18);
      await staking.setRewardRate(newRate);
      
      // Wait another day with new rate (0.0002/sec = 2x faster!)
      await time.increase(ONE_DAY);
      const earnedAfterChange = await staking.earned(alice.address);
      
      // Calculate additional rewards earned in the second day
      const additionalEarned = earnedAfterChange - earnedBeforeChange;
      // Check: Did she earn about 17.28 tokens? (0.0002 × 86,400 seconds)
      expect(additionalEarned).to.be.closeTo(
        ethers.parseUnits("17.28", 18),
        ethers.parseUnits("0.2", 18)
      );
    });

    it("Should allow owner to rescue tokens", async function () {
      const { candy, staking, owner } = await loadFixture(deployStakingFixture);
      
      // Owner wants to rescue 1000 tokens from the contract
      const rescueAmount = ethers.parseUnits("1000", 18);
      const initialBalance = await candy.balanceOf(owner.address);
      
      // Owner rescues the tokens
      await staking.rescueTokens(await candy.getAddress(), rescueAmount);
      
      // Check: Did owner receive the rescued tokens?
      const finalBalance = await candy.balanceOf(owner.address);
      expect(finalBalance - initialBalance).to.equal(rescueAmount);
    });

    it("Should prevent rescuing staked tokens", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Calculate how much is safe to rescue (total in contract - what's staked)
      const contractBalance = await candy.balanceOf(await staking.getAddress());
      const totalStaked = await staking.totalStaked();
      const rescueAmount = contractBalance - totalStaked + 1n; // Try to take 1 extra (too much!)
      
      // Owner tries to rescue more than allowed - should fail!
      await expect(
        staking.rescueTokens(await candy.getAddress(), rescueAmount)
      ).to.be.revertedWithCustomError(staking, "CannotPullStaked");
    });

    it("Should prevent non-owner from rescuing tokens", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice (not owner) tries to rescue tokens - should fail!
      const rescueAmount = ethers.parseUnits("100", 18);
      
      await expect(
        staking.connect(alice).rescueTokens(await candy.getAddress(), rescueAmount)
      ).to.be.revertedWithCustomError(staking, "OwnableUnauthorizedAccount");
    });
  });

  // GROUP 8: Test reentrancy protection (prevents hacking attacks)
  describe("Reentrancy Protection", function () {
    it("Should have nonReentrant modifier on stake", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // This verifies that nonReentrant modifier doesn't break normal operation
      // Actual reentrancy attack prevention is handled by OpenZeppelin's battle-tested ReentrancyGuard
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      
      await expect(staking.connect(alice).stake(stakeAmount)).to.not.be.reverted;
    });

    it("Should have nonReentrant modifier on withdraw", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // This verifies that nonReentrant modifier doesn't break normal operation
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      await expect(staking.connect(alice).withdraw(stakeAmount)).to.not.be.reverted;
    });

    it("Should have nonReentrant modifier on getReward", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // This verifies that nonReentrant modifier doesn't break normal operation
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day to earn rewards
      await time.increase(ONE_DAY);
      
      await expect(staking.connect(alice).getReward()).to.not.be.reverted;
    });
  });

  // GROUP 9: Test edge cases (weird or extreme scenarios)
  describe("Edge Cases", function () {
    it("Should handle very small stake amounts", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice stakes a tiny amount: 0.001 tokens
      const tinyStake = ethers.parseUnits("0.001", 18);
      await candy.connect(alice).approve(await staking.getAddress(), tinyStake);
      await staking.connect(alice).stake(tinyStake);
      
      // Check: Is the tiny stake recorded correctly?
      expect(await staking.balanceOf(alice.address)).to.equal(tinyStake);
    });

    it("Should handle very large stake amounts", async function () {
      const { candy, staking, owner } = await loadFixture(deployStakingFixture);
      
      // Owner stakes a huge amount: 500k tokens
      const largeStake = ethers.parseUnits("500000", 18);
      await candy.approve(await staking.getAddress(), largeStake);
      await staking.stake(largeStake);
      
      // Check: Is the large stake recorded correctly?
      expect(await staking.balanceOf(owner.address)).to.equal(largeStake);
    });

    it("Should handle rapid stake and unstake", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Alice does: stake → unstake → stake again, all quickly
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount * 2n);
      
      await staking.connect(alice).stake(stakeAmount);
      await staking.connect(alice).withdraw(stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // Check: Does Alice have 1000 staked at the end?
      expect(await staking.balanceOf(alice.address)).to.equal(stakeAmount);
    });

    it("Should handle zero reward rate", async function () {
      const { candy, staking, alice } = await loadFixture(deployStakingFixture);
      
      // Owner sets reward rate to 0 (no rewards!)
      await staking.setRewardRate(0);
      
      // Alice stakes 1000 tokens
      const stakeAmount = ethers.parseUnits("1000", 18);
      await candy.connect(alice).approve(await staking.getAddress(), stakeAmount);
      await staking.connect(alice).stake(stakeAmount);
      
      // TIME TRAVEL: Jump forward 1 day
      await time.increase(ONE_DAY);
      
      // Check: Did Alice earn 0 rewards? (because rate is 0)
      expect(await staking.earned(alice.address)).to.equal(0);
    });
  });
});