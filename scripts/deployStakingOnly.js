// Deploy only the staking contract (token already deployed)
const hre = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("🚀 DEPLOYING STAKING CONTRACT ONLY");
    console.log("========================================\n");

    const [deployer] = await ethers.getSigners();
    const OWNER_ADDRESS = process.env.OWNER_ADDRESS;
    const CANDY_ADDRESS = "0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8"; // Your deployed token

    console.log("Deployer:", deployer.address);
    console.log("Owner:", OWNER_ADDRESS);
    console.log("CANDY Token:", CANDY_ADDRESS);
    console.log("");

    // Deploy staking contract
    console.log("📦 Deploying CandyStaking...");
    const CandyStaking = await ethers.getContractFactory("CandyStaking");
    const staking = await CandyStaking.deploy(CANDY_ADDRESS, OWNER_ADDRESS);
    await staking.waitForDeployment();

    const stakingAddress = await staking.getAddress();
    console.log("✅ CandyStaking deployed to:", stakingAddress);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });