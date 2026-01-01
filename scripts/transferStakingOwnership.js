// Transfer ownership of CandyStaking to the correct owner
const hre = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("🔄 TRANSFERRING STAKING OWNERSHIP");
    console.log("========================================\n");

    const [deployer] = await ethers.getSigners();
    
    // Your deployed staking contract address
    const STAKING_ADDRESS = "0x2bd2799c621Cf25b02B4A6403736EA2374eAA431";
    const OWNER_ADDRESS = process.env.OWNER_ADDRESS;

    if (!OWNER_ADDRESS) {
        console.error("❌ OWNER_ADDRESS not set in .env");
        process.exit(1);
    }

    console.log("Current deployer:", deployer.address);
    console.log("New owner:", OWNER_ADDRESS);
    console.log("Staking contract:", STAKING_ADDRESS);
    console.log("");

    // Get contract instance
    const staking = await ethers.getContractAt("CandyStaking", STAKING_ADDRESS);

    // Check current owner
    const currentOwner = await staking.owner();
    console.log("Current staking owner:", currentOwner);

    if (currentOwner.toLowerCase() === OWNER_ADDRESS.toLowerCase()) {
        console.log("✅ Already correct owner!");
        return;
    }

    if (currentOwner.toLowerCase() !== deployer.address.toLowerCase()) {
        console.error("❌ You are not the current owner!");
        console.error("Current owner must transfer ownership");
        return;
    }

    // Transfer ownership
    console.log("\n🔄 Transferring ownership...");
    const tx = await staking.transferOwnership(OWNER_ADDRESS);
    console.log("Transaction hash:", tx.hash);
    
    console.log("⏳ Waiting for confirmation...");
    await tx.wait();

    // Wait a moment for state to update
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Verify
    const newOwner = await staking.owner();
    console.log("\n✅ Ownership transferred!");
    console.log("New owner:", newOwner);
    
    if (newOwner.toLowerCase() === OWNER_ADDRESS.toLowerCase()) {
        console.log("✅ Verification passed!");
        console.log("\n🎉 Staking contract ownership successfully transferred!");
    } else {
        console.error("❌ Verification failed - owner mismatch!");
        console.log("Check transaction on BaseScan:");
        console.log(`https://basescan.org/tx/${tx.hash}`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });