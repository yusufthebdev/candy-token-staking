// Transfer ownership of CANDYToken to the correct owner
const hre = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("🔄 TRANSFERRING TOKEN OWNERSHIP");
    console.log("========================================\n");

    const [deployer] = await ethers.getSigners();
    
    // Your deployed token address
    const CANDY_ADDRESS = "0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8";
    const OWNER_ADDRESS = process.env.OWNER_ADDRESS;

    if (!OWNER_ADDRESS) {
        console.error("❌ OWNER_ADDRESS not set in .env");
        process.exit(1);
    }

    console.log("Current deployer:", deployer.address);
    console.log("New owner:", OWNER_ADDRESS);
    console.log("");

    // Get contract instance
    const candy = await ethers.getContractAt("CANDYToken", CANDY_ADDRESS);

    // Check current owner
    const currentOwner = await candy.owner();
    console.log("Current token owner:", currentOwner);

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
    const tx = await candy.transferOwnership(OWNER_ADDRESS);
    console.log("Transaction hash:", tx.hash);
    
    console.log("⏳ Waiting for confirmation...");
    await tx.wait();

    // Verify
    const newOwner = await candy.owner();
    console.log("\n✅ Ownership transferred!");
    console.log("New owner:", newOwner);
    
    if (newOwner.toLowerCase() === OWNER_ADDRESS.toLowerCase()) {
        console.log("✅ Verification passed!");
    } else {
        console.error("❌ Verification failed - owner mismatch!");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });