// MAINNET DEPLOYMENT SCRIPT
// CRITICAL: This deploys to Base Mainnet with real ETH
// Make sure you've run preDeploymentCheck.js first!

const hre = require("hardhat");
const { ethers } = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("🚀 DEPLOYING TO BASE MAINNET");
    console.log("========================================\n");

    // Get deployer
    const [deployer] = await ethers.getSigners();
    console.log("📝 Deployment Details:");
    console.log(`  Deployer Address: ${deployer.address}`);
    
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`  Deployer Balance: ${ethers.formatEther(balance)} ETH`);

    // Get owner address from environment
    const OWNER_ADDRESS = process.env.OWNER_ADDRESS;
    
    if (!OWNER_ADDRESS) {
        console.error("❌ ERROR: OWNER_ADDRESS not set in .env file!");
        console.error("Add: OWNER_ADDRESS=your_actual_owner_address");
        process.exit(1);
    }

    console.log(`  Owner Address: ${OWNER_ADDRESS}`);
    
    // Verify owner address is valid
    if (!ethers.isAddress(OWNER_ADDRESS)) {
        console.error("❌ ERROR: OWNER_ADDRESS is not a valid Ethereum address!");
        process.exit(1);
    }

    // Check network
    const network = await ethers.provider.getNetwork();
    console.log(`  Network: ${network.name} (Chain ID: ${network.chainId})`);
    
    if (network.chainId !== 8453n) {
        console.error("❌ ERROR: Not on Base Mainnet!");
        console.error("Run with: --network baseMainnet");
        process.exit(1);
    }

    console.log("\n⏳ Starting deployment...\n");

    // Add a 5-second delay to allow cancellation
    console.log("⚠️  FINAL WARNING: Deploying to MAINNET in 5 seconds...");
    console.log("Press Ctrl+C to cancel!");
    await new Promise(resolve => setTimeout(resolve, 5000));

    // ========== STEP 1: Deploy CANDYToken ==========
    console.log("📦 Step 1: Deploying CANDYToken...");
    
    const CANDYToken = await ethers.getContractFactory("CANDYToken");
    
    // Deploy with owner specified in constructor
    // NOTE: CANDYToken constructor uses Ownable(msg.sender) 
    // So we need to transfer ownership after deployment
    const candy = await CANDYToken.deploy();
    await candy.waitForDeployment();
    
    const candyAddress = await candy.getAddress();
    console.log(`  ✅ CANDYToken deployed to: ${candyAddress}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });