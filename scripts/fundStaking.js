// Fund the staking contract with CANDY tokens
const hre = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("💰 FUNDING STAKING CONTRACT");
    console.log("========================================\n");

    const [signer] = await ethers.getSigners();
    const CANDY_ADDRESS = "0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8";
    const STAKING_ADDRESS = "0x2bd2799c621Cf25b02B4A6403736EA2374eAA431";
    
    // Amount to fund (adjust as needed)
    // Example: 1,000,000 CANDY tokens (adjust decimals based on your token)
    const FUND_AMOUNT = ethers.parseUnits("100000", 18); // 18 decimals

    console.log("Your wallet:", signer.address);
    console.log("CANDY Token:", CANDY_ADDRESS);
    console.log("Staking Contract:", STAKING_ADDRESS);
    console.log("");

    // Get contract instances
    const candy = await ethers.getContractAt("CANDYToken", CANDY_ADDRESS);
    const staking = await ethers.getContractAt("CandyStaking", STAKING_ADDRESS);

    // Check your balance
    const yourBalance = await candy.balanceOf(signer.address);
    console.log("Your CANDY balance:", ethers.formatUnits(yourBalance, 18));
    console.log("Amount to fund:", ethers.formatUnits(FUND_AMOUNT, 18));
    console.log("");

    if (yourBalance < FUND_AMOUNT) {
        console.error("❌ Insufficient balance!");
        console.error(`You need ${ethers.formatUnits(FUND_AMOUNT, 18)} CANDY but only have ${ethers.formatUnits(yourBalance, 18)}`);
        return;
    }

    // Check current staking contract balance
    const currentStakingBalance = await candy.balanceOf(STAKING_ADDRESS);
    console.log("Current staking balance:", ethers.formatUnits(currentStakingBalance, 18), "CANDY");
    console.log("");

    // Transfer tokens to staking contract
    console.log("🔄 Transferring tokens to staking contract...");
    const tx = await candy.transfer(STAKING_ADDRESS, FUND_AMOUNT);
    console.log("Transaction hash:", tx.hash);
    
    console.log("⏳ Waiting for confirmation...");
    await tx.wait();

    // Wait a moment for state to update
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Verify new balance
    const newStakingBalance = await candy.balanceOf(STAKING_ADDRESS);
    const newYourBalance = await candy.balanceOf(signer.address);

    console.log("\n✅ Transfer completed!");
    console.log("");
    console.log("📊 Updated Balances:");
    console.log("Your balance:", ethers.formatUnits(newYourBalance, 18), "CANDY");
    console.log("Staking balance:", ethers.formatUnits(newStakingBalance, 18), "CANDY");
    console.log("");

    if (newStakingBalance >= currentStakingBalance + FUND_AMOUNT) {
        console.log("✅ Verification passed!");
        console.log(`Staking contract funded with ${ethers.formatUnits(FUND_AMOUNT, 18)} CANDY`);
    } else {
        console.error("⚠️ Balance verification unclear - check transaction on BaseScan");
    }

    console.log("\nView transaction:");
    console.log(`https://basescan.org/tx/${tx.hash}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });