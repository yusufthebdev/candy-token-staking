// Check ownership of both Token and Staking contracts
const hre = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("🔍 CHECKING CONTRACT OWNERSHIP");
    console.log("========================================\n");

    const [signer] = await ethers.getSigners();
    const CANDY_ADDRESS = "0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8";
    const STAKING_ADDRESS = "0x2bd2799c621Cf25b02B4A6403736EA2374eAA431";
    
    console.log("Your wallet:", signer.address);
    console.log("");

    // Check Token ownership
    console.log("📊 CANDY TOKEN");
    console.log("Address:", CANDY_ADDRESS);
    const candy = await ethers.getContractAt("CANDYToken", CANDY_ADDRESS);
    const tokenOwner = await candy.owner();
    console.log("Owner:", tokenOwner);
    
    if (tokenOwner.toLowerCase() === signer.address.toLowerCase()) {
        console.log("✅ You are the token owner!");
    } else {
        console.log("❌ You are NOT the token owner");
    }
    
    console.log("");

    // Check Staking ownership
    console.log("🎯 CANDY STAKING");
    console.log("Address:", STAKING_ADDRESS);
    const staking = await ethers.getContractAt("CandyStaking", STAKING_ADDRESS);
    const stakingOwner = await staking.owner();
    console.log("Owner:", stakingOwner);
    
    if (stakingOwner.toLowerCase() === signer.address.toLowerCase()) {
        console.log("✅ You are the staking owner!");
    } else {
        console.log("❌ You are NOT the staking owner");
    }

    console.log("");
    console.log("========================================");
    
    // Summary
    const bothOwned = (tokenOwner.toLowerCase() === signer.address.toLowerCase() && 
                       stakingOwner.toLowerCase() === signer.address.toLowerCase());
    
    if (bothOwned) {
        console.log("🎉 You own BOTH contracts!");
    } else if (tokenOwner.toLowerCase() === stakingOwner.toLowerCase()) {
        console.log("ℹ️  Both contracts have the same owner");
        console.log("   Owner:", tokenOwner);
    } else {
        console.log("⚠️  Contracts have different owners!");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });