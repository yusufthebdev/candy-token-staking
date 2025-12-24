// Import testing tools - these help us test our smart contracts
const { expect } = require("chai"); // expect helps us check if things are correct
const { ethers } = require("hardhat"); // ethers helps us talk to the blockchain
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers"); // loadFixture helps us reuse test setup

describe("CANDYToken", function () {
  // This function sets up our test environment - like preparing a game board before playing
  async function deployCandyTokenFixture() {
    // Get 4 fake wallets to test with (like 4 players in a game)
    const [owner, alice, bob, charlie] = await ethers.getSigners();
    
    // Deploy a brand new CANDYToken contract (like creating a fresh candy jar)
    const CANDYToken = await ethers.getContractFactory("CANDYToken");
    const candy = await CANDYToken.deploy();
    
    // Return everything we need for our tests
    return { candy, owner, alice, bob, charlie };
  }

  // GROUP 1: Test that deployment (creating the contract) works correctly
  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      // Load our test setup (get the candy jar ready)
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Check: Is the name "Candy Token"?
      expect(await candy.name()).to.equal("Candy Token");
      // Check: Is the symbol "CANDY"?
      expect(await candy.symbol()).to.equal("CANDY");
    });

    it("Should mint 1,000,000 tokens to the owner", async function () {
      const { candy, owner } = await loadFixture(deployCandyTokenFixture);
      
      // Check how many tokens the owner has
      const ownerBalance = await candy.balanceOf(owner.address);
      // Check the total supply of all tokens
      const totalSupply = await candy.totalSupply();
      // This is what we expect: 1 million tokens with 18 decimals
      const expectedAmount = ethers.parseUnits("1000000", 18);
      
      // Check: Does owner have 1 million tokens?
      expect(ownerBalance).to.equal(expectedAmount);
      // Check: Is the total supply 1 million?
      expect(totalSupply).to.equal(expectedAmount);
    });

    it("Should set the deployer as the owner", async function () {
      const { candy, owner } = await loadFixture(deployCandyTokenFixture);
      
      // Check: Is the person who deployed the contract the owner?
      expect(await candy.owner()).to.equal(owner.address);
    });

    it("Should have 18 decimals", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Check: Does the token have 18 decimals? (like cents for dollars)
      expect(await candy.decimals()).to.equal(18);
    });
  });

  // GROUP 2: Test that transfers (sending tokens) work correctly
  describe("Transfers", function () {
    it("Should transfer tokens between accounts", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // We want to send 1000 tokens to Alice
      const transferAmount = ethers.parseUnits("1000", 18);
      
      // Send tokens from owner to Alice and check balances changed correctly
      await expect(candy.transfer(alice.address, transferAmount))
        .to.changeTokenBalances(
          candy, // Which token contract to check
          [owner, alice], // Who to check
          [-transferAmount, transferAmount] // Owner loses, Alice gains
        );
    });

    it("Should emit Transfer event on transfer", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      const transferAmount = ethers.parseUnits("1000", 18);
      
      // Check: Does the contract announce "Transfer" when tokens move?
      await expect(candy.transfer(alice.address, transferAmount))
        .to.emit(candy, "Transfer") // Listen for Transfer event
        .withArgs(owner.address, alice.address, transferAmount); // With these details
    });

    it("Should fail when sender has insufficient balance", async function () {
      const { candy, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Alice has 0 tokens but tries to send 1 token - should fail!
      const largeAmount = ethers.parseUnits("1", 18);
      
      // Check: Does it fail with "not enough balance" error?
      await expect(
        candy.connect(alice).transfer(bob.address, largeAmount)
      ).to.be.revertedWithCustomError(candy, "ERC20InsufficientBalance");
    });

    it("Should fail when transferring to zero address", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      const amount = ethers.parseUnits("100", 18);
      
      // Check: Can't send tokens to address 0x000...000 (burning them)
      await expect(
        candy.transfer(ethers.ZeroAddress, amount)
      ).to.be.revertedWithCustomError(candy, "ERC20InvalidReceiver");
    });
  });

  // GROUP 3: Test allowances (letting someone spend your tokens for you)
  describe("Allowances", function () {
    it("Should approve tokens for delegated transfer", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Owner says "Alice can spend 500 of my tokens"
      const approvalAmount = ethers.parseUnits("500", 18);
      
      // Check: Does it announce the approval?
      await expect(candy.approve(alice.address, approvalAmount))
        .to.emit(candy, "Approval")
        .withArgs(owner.address, alice.address, approvalAmount);
      
      // Check: Can we see the allowance amount?
      expect(await candy.allowance(owner.address, alice.address))
        .to.equal(approvalAmount);
    });

    it("Should allow transferFrom with sufficient allowance", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Step 1: Owner approves Alice to spend 1000 tokens
      const approvalAmount = ethers.parseUnits("1000", 18);
      const transferAmount = ethers.parseUnits("500", 18);
      
      await candy.approve(alice.address, approvalAmount);
      
      // Step 2: Alice uses the approval to send owner's tokens to Bob
      await expect(
        candy.connect(alice).transferFrom(owner.address, bob.address, transferAmount)
      ).to.changeTokenBalances(
        candy,
        [owner, bob],
        [-transferAmount, transferAmount] // Owner loses, Bob gains
      );
      
      // Check: Is the remaining allowance correct? (1000 - 500 = 500)
      expect(await candy.allowance(owner.address, alice.address))
        .to.equal(approvalAmount - transferAmount);
    });

    it("Should fail transferFrom with insufficient allowance", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      const transferAmount = ethers.parseUnits("100", 18);
      
      // Alice tries to spend owner's tokens without approval - should fail!
      await expect(
        candy.connect(alice).transferFrom(owner.address, bob.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "ERC20InsufficientAllowance");
    });
  });

  // GROUP 4: Test the pause button (emergency stop feature)
  describe("Pausable", function () {
    it("Should allow owner to pause the contract", async function () {
      const { candy, owner } = await loadFixture(deployCandyTokenFixture);
      
      // Owner presses the big red pause button
      await expect(candy.pause())
        .to.emit(candy, "Paused")
        .withArgs(owner.address);
      
      // Check: Is the contract paused now?
      expect(await candy.paused()).to.equal(true);
    });

    it("Should allow owner to unpause the contract", async function () {
      const { candy, owner } = await loadFixture(deployCandyTokenFixture);
      
      // First pause it
      await candy.pause();
      
      // Then unpause it
      await expect(candy.unpause())
        .to.emit(candy, "Unpaused")
        .withArgs(owner.address);
      
      // Check: Is it unpaused now?
      expect(await candy.paused()).to.equal(false);
    });

    it("Should prevent non-owner from pausing", async function () {
      const { candy, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Alice (not the owner) tries to pause - should fail!
      await expect(
        candy.connect(alice).pause()
      ).to.be.revertedWithCustomError(candy, "OwnableUnauthorizedAccount");
    });

    it("Should prevent transfers when paused", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Pause the contract
      await candy.pause();
      
      const transferAmount = ethers.parseUnits("100", 18);
      
      // Try to transfer while paused - should fail!
      await expect(
        candy.transfer(alice.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "EnforcedPause");
    });

    it("Should allow transfers after unpausing", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Pause, then unpause
      await candy.pause();
      await candy.unpause();
      
      const transferAmount = ethers.parseUnits("100", 18);
      
      // Now transfers should work again!
      await expect(candy.transfer(alice.address, transferAmount))
        .to.changeTokenBalance(candy, alice, transferAmount);
    });

    it("Should fail to pause when already paused", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Pause once
      await candy.pause();
      
      // Try to pause again - should fail!
      await expect(candy.pause())
        .to.be.revertedWithCustomError(candy, "EnforcedPause");
    });

    it("Should fail to unpause when not paused", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Try to unpause when already unpaused - should fail!
      await expect(candy.unpause())
        .to.be.revertedWithCustomError(candy, "ExpectedPause");
    });
  });

  // GROUP 5: Test the blacklist (naughty list)
  describe("Blacklist", function () {
    it("Should allow owner to add address to blacklist", async function () {
      const { candy, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Owner puts Alice on the naughty list
      await candy.addToBlacklist(alice.address);
      
      // Check: Is Alice blacklisted now?
      expect(await candy.isBlacklisted(alice.address)).to.equal(true);
    });

    it("Should allow owner to remove address from blacklist", async function () {
      const { candy, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Put Alice on the list, then take her off
      await candy.addToBlacklist(alice.address);
      await candy.removeFromBlacklist(alice.address);
      
      // Check: Is Alice off the naughty list now?
      expect(await candy.isBlacklisted(alice.address)).to.equal(false);
    });

    it("Should prevent non-owner from blacklisting", async function () {
      const { candy, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Alice (not owner) tries to blacklist Bob - should fail!
      await expect(
        candy.connect(alice).addToBlacklist(bob.address)
      ).to.be.revertedWithCustomError(candy, "OwnableUnauthorizedAccount");
    });

    it("Should prevent blacklisting zero address", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Can't blacklist the zero address (0x000...000)
      await expect(
        candy.addToBlacklist(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(candy, "ZeroAddress");
    });

    it("Should prevent blacklisting already blacklisted address", async function () {
      const { candy, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Blacklist Alice once
      await candy.addToBlacklist(alice.address);
      
      // Try to blacklist Alice again - should fail!
      await expect(
        candy.addToBlacklist(alice.address)
      ).to.be.revertedWithCustomError(candy, "AlreadyBlacklisted");
    });

    it("Should prevent blacklisted sender from transferring", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Give Alice some tokens first
      const transferAmount = ethers.parseUnits("100", 18);
      await candy.transfer(alice.address, transferAmount);
      
      // Put Alice on the naughty list
      await candy.addToBlacklist(alice.address);
      
      // Alice tries to send tokens - should fail!
      await expect(
        candy.connect(alice).transfer(bob.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "SenderBlacklisted");
    });

    it("Should prevent transfers to blacklisted recipient", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Put Alice on the naughty list
      await candy.addToBlacklist(alice.address);
      
      const transferAmount = ethers.parseUnits("100", 18);
      
      // Owner tries to send to blacklisted Alice - should fail!
      await expect(
        candy.transfer(alice.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "RecipientBlacklisted");
    });

    it("Should allow transfers after removing from blacklist", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Give Alice tokens
      const transferAmount = ethers.parseUnits("100", 18);
      await candy.transfer(alice.address, transferAmount);
      
      // Blacklist Alice, then remove her from blacklist
      await candy.addToBlacklist(alice.address);
      await candy.removeFromBlacklist(alice.address);
      
      // Now Alice should be able to transfer again!
      await expect(
        candy.connect(alice).transfer(bob.address, transferAmount)
      ).to.changeTokenBalance(candy, bob, transferAmount);
    });
  });

  // GROUP 6: Test ERC20Permit (gasless approvals - magic permission slip)
  describe("ERC20Permit", function () {
    it("Should have correct domain separator", async function () {
      const { candy } = await loadFixture(deployCandyTokenFixture);
      
      // Check: Does the contract have a unique identifier?
      const domain = await candy.DOMAIN_SEPARATOR();
      expect(domain).to.not.equal(ethers.ZeroHash);
    });

    it("Should allow permit for gasless approval", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Alice wants to give owner permission to spend 2000 of her tokens
      const permitAmount = ethers.parseUnits("2000", 18);
      const nonce = await candy.nonces(alice.address); // Alice's signature counter
      const deadline = ethers.MaxUint256; // Never expires
      
      // This is like a permission form that needs to be signed
      const domain = {
        name: "Candy Token",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: await candy.getAddress()
      };
      
      // The fields on the permission form
      const types = {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ]
      };
      
      // Fill out the form with details
      const message = {
        owner: alice.address,
        spender: owner.address,
        value: permitAmount,
        nonce: nonce,
        deadline: deadline
      };
      
      // Alice signs the form (costs NO gas!)
      const signature = await alice.signTypedData(domain, types, message);
      const sig = ethers.Signature.from(signature);
      
      // Owner submits Alice's signed form to the blockchain
      await expect(
        candy.permit(
          alice.address,
          owner.address,
          permitAmount,
          deadline,
          sig.v,
          sig.r,
          sig.s
        )
      ).to.emit(candy, "Approval")
        .withArgs(alice.address, owner.address, permitAmount);
      
      // Check: Does owner now have permission to spend Alice's tokens?
      expect(await candy.allowance(alice.address, owner.address))
        .to.equal(permitAmount);
    });

    it("Should increment nonce after permit", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Check Alice's signature counter before
      const initialNonce = await candy.nonces(alice.address);
      const permitAmount = ethers.parseUnits("1000", 18);
      const deadline = ethers.MaxUint256;
      
      const domain = {
        name: "Candy Token",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: await candy.getAddress()
      };
      
      const types = {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ]
      };
      
      const message = {
        owner: alice.address,
        spender: owner.address,
        value: permitAmount,
        nonce: initialNonce,
        deadline: deadline
      };
      
      const signature = await alice.signTypedData(domain, types, message);
      const sig = ethers.Signature.from(signature);
      
      // Submit the permit
      await candy.permit(
        alice.address,
        owner.address,
        permitAmount,
        deadline,
        sig.v,
        sig.r,
        sig.s
      );
      
      // Check: Did the counter increase by 1? (prevents replay attacks)
      expect(await candy.nonces(alice.address)).to.equal(initialNonce + 1n);
    });

    it("Should reject permit with invalid signature", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      const permitAmount = ethers.parseUnits("1000", 18);
      const nonce = await candy.nonces(alice.address);
      const deadline = ethers.MaxUint256;
      
      const domain = {
        name: "Candy Token",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: await candy.getAddress()
      };
      
      const types = {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ]
      };
      
      const message = {
        owner: alice.address,
        spender: owner.address,
        value: permitAmount,
        nonce: nonce,
        deadline: deadline
      };
      
      // Bob signs the form instead of Alice (fraud attempt!)
      const signature = await bob.signTypedData(domain, types, message);
      const sig = ethers.Signature.from(signature);
      
      // Try to submit Bob's fake signature - should fail!
      await expect(
        candy.permit(
          alice.address,
          owner.address,
          permitAmount,
          deadline,
          sig.v,
          sig.r,
          sig.s
        )
      ).to.be.revertedWithCustomError(candy, "ERC2612InvalidSigner");
    });

    it("Should reject expired permit", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      const permitAmount = ethers.parseUnits("1000", 18);
      const nonce = await candy.nonces(alice.address);
      const deadline = 1n; // Already expired (timestamp 1 second after epoch)
      
      const domain = {
        name: "Candy Token",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: await candy.getAddress()
      };
      
      const types = {
        Permit: [
          { name: "owner", type: "address" },
          { name: "spender", type: "address" },
          { name: "value", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ]
      };
      
      const message = {
        owner: alice.address,
        spender: owner.address,
        value: permitAmount,
        nonce: nonce,
        deadline: deadline
      };
      
      const signature = await alice.signTypedData(domain, types, message);
      const sig = ethers.Signature.from(signature);
      
      // Try to use an expired permit - should fail!
      await expect(
        candy.permit(
          alice.address,
          owner.address,
          permitAmount,
          deadline,
          sig.v,
          sig.r,
          sig.s
        )
      ).to.be.revertedWithCustomError(candy, "ERC2612ExpiredSignature");
    });
  });

  // GROUP 7: Test ownership features
  describe("Ownership", function () {
    it("Should allow owner to transfer ownership", async function () {
      const { candy, owner, alice } = await loadFixture(deployCandyTokenFixture);
      
      // Owner gives control to Alice
      await expect(candy.transferOwnership(alice.address))
        .to.emit(candy, "OwnershipTransferred")
        .withArgs(owner.address, alice.address);
      
      // Check: Is Alice the new owner?
      expect(await candy.owner()).to.equal(alice.address);
    });

    it("Should prevent non-owner from transferring ownership", async function () {
      const { candy, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Alice (not owner) tries to give ownership to Bob - should fail!
      await expect(
        candy.connect(alice).transferOwnership(bob.address)
      ).to.be.revertedWithCustomError(candy, "OwnableUnauthorizedAccount");
    });

    it("Should allow owner to renounce ownership", async function () {
      const { candy, owner } = await loadFixture(deployCandyTokenFixture);
      
      // Owner gives up control forever (no more owner!)
      await expect(candy.renounceOwnership())
        .to.emit(candy, "OwnershipTransferred")
        .withArgs(owner.address, ethers.ZeroAddress);
      
      // Check: Is there no owner now?
      expect(await candy.owner()).to.equal(ethers.ZeroAddress);
    });
  });

  // GROUP 8: Test complex real-world scenarios
  describe("Integration Tests", function () {
    it("Should handle complex multi-user scenario", async function () {
      const { candy, owner, alice, bob, charlie } = await loadFixture(deployCandyTokenFixture);
      
      // Set up amounts to transfer
      const amount1 = ethers.parseUnits("10000", 18);
      const amount2 = ethers.parseUnits("5000", 18);
      const amount3 = ethers.parseUnits("2000", 18);
      
      // Owner sends tokens to Alice and Bob
      await candy.transfer(alice.address, amount1);
      await candy.transfer(bob.address, amount2);
      
      // Alice sends tokens to Charlie
      await candy.connect(alice).transfer(charlie.address, amount3);
      
      // Check: Did everyone get the right amounts?
      expect(await candy.balanceOf(charlie.address)).to.equal(amount3);
      expect(await candy.balanceOf(alice.address)).to.equal(amount1 - amount3);
    });

    it("Should enforce all restrictions together", async function () {
      const { candy, owner, alice, bob } = await loadFixture(deployCandyTokenFixture);
      
      // Give Alice some tokens
      const transferAmount = ethers.parseUnits("1000", 18);
      await candy.transfer(alice.address, transferAmount);
      
      // Turn on BOTH pause and blacklist
      await candy.pause();
      await candy.addToBlacklist(bob.address);
      
      // Alice tries to send to Bob while paused - pause blocks it first!
      await expect(
        candy.connect(alice).transfer(bob.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "EnforcedPause");
      
      // Unpause
      await candy.unpause();
      
      // Alice tries again - now blacklist blocks it!
      await expect(
        candy.connect(alice).transfer(bob.address, transferAmount)
      ).to.be.revertedWithCustomError(candy, "RecipientBlacklisted");
    });
  });
});