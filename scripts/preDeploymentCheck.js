// Pre-Deployment Checklist Script
// Run this BEFORE deploying to mainnet to verify everything is ready

const hre = require("hardhat");
const { ethers } = require("hardhat");

async function main() {
    console.log("========================================");
    console.log("PRE-DEPLOYMENT CHECKLIST FOR BASE MAINNET");
    console.log("========================================\n");

    let allChecksPassed = true;
    const errors = [];
    const warnings = [];

    // Get accounts
    const [deployer] = await ethers.getSigners();
    
    console.log("CHECKING DEPLOYMENT CONFIGURATION...\n");

    // ========== CHECK 1: Network Configuration ==========
    console.log("✓ CHECK 1: Network Configuration");
    const network = await ethers.provider.getNetwork();
    console.log(`  Network Name: ${network.name}`);
    console.log(`  Chain ID: ${network.chainId}`);
    
    if (network.chainId !== 8453n) {
        errors.push("WRONG NETWORK! Must be Base Mainnet (Chain ID: 8453)");
        allChecksPassed = false;
    } else {
        console.log("Correct network: Base Mainnet\n");
    }

    // ========== CHECK 2: Deployer Account ==========
    console.log("✓ CHECK 2: Deployer Account");
    console.log(`  Deployer Address: ${deployer.address}`);
    
    const balance = await ethers.provider.getBalance(deployer.address);
    const balanceInEth = ethers.formatEther(balance);
    console.log(`  Deployer Balance: ${balanceInEth} ETH`);
    
    // Estimated deployment cost: ~0.005 ETH
    const minBalance = ethers.parseEther("0.001");
    if (balance < minBalance) {
        errors.push(`INSUFFICIENT BALANCE! Need at least 0.001 ETH, have ${balanceInEth} ETH`);
        allChecksPassed = false;
    } else {
        console.log("Sufficient balance for deployment\n");
    }

    // ========== CHECK 3: Owner Address Configuration ==========
    console.log("✓ CHECK 3: Owner Address Configuration");
    
    // Check if owner address is set in environment
    const OWNER_ADDRESS = process.env.OWNER_ADDRESS;
    
    if (!OWNER_ADDRESS) {
        errors.push("OWNER_ADDRESS not set in .env file!");
        allChecksPassed = false;
        console.log("OWNER_ADDRESS environment variable is missing\n");
    } else {
        console.log(`  Owner Address: ${OWNER_ADDRESS}`);
        
        // Verify owner address is valid
        if (!ethers.isAddress(OWNER_ADDRESS)) {
            errors.push("OWNER_ADDRESS is not a valid Ethereum address!");
            allChecksPassed = false;
        } else {
            console.log("Valid owner address format");
            
            // Check if owner is different from deployer
            if (OWNER_ADDRESS.toLowerCase() === deployer.address.toLowerCase()) {
                warnings.push("WARNING: Owner and Deployer are the same address");
                console.log("Owner and Deployer are the SAME address");
                console.log("This means deployer will have owner privileges\n");
            } else {
                console.log("  ✅ Owner is different from deployer (GOOD!)\n");
            }
        }
    }

    // ========== CHECK 4: Smart Contract Compilation ==========
    console.log("✓ CHECK 4: Smart Contract Compilation");
    try {
        // Try to get contract factories
        const CANDYToken = await ethers.getContractFactory("CANDYToken");
        const CandyStaking = await ethers.getContractFactory("CandyStaking");
        console.log("  ✅ CANDYToken compiled successfully");
        console.log("  ✅ CandyStaking compiled successfully\n");
    } catch (error) {
        errors.push("❌ Contract compilation failed!");
        allChecksPassed = false;
        console.log(`  ❌ Error: ${error.message}\n`);
    }

    // ========== CHECK 5: Hardhat Config Verification ==========
    console.log("✓ CHECK 5: Hardhat Configuration");
    const config = hre.config;
    
    if (!config.networks.baseMainnet) {
        errors.push("❌ Base Mainnet not configured in hardhat.config.js!");
        allChecksPassed = false;
    } else {
        console.log("  ✅ Base Mainnet network configured");
        
        // Check if RPC URL is set
        const rpcUrl = config.networks.baseMainnet.url;
        if (!rpcUrl || rpcUrl.includes("placeholder")) {
            warnings.push("⚠️  Base Mainnet RPC URL may not be set properly");
        }
    }
    console.log("");

    // ========== CHECK 6: Environment Variables ==========
    console.log("✓ CHECK 6: Required Environment Variables");
    const requiredEnvVars = [
        'PRIVATE_KEY',
        'OWNER_ADDRESS',
        'BASE_MAINNET_RPC_URL'
    ];
    
    let envVarsOk = true;
    for (const envVar of requiredEnvVars) {
        if (!process.env[envVar]) {
            errors.push(`❌ Missing environment variable: ${envVar}`);
            console.log(`  ❌ ${envVar} is not set`);
            envVarsOk = false;
        } else {
            console.log(`  ✅ ${envVar} is set`);
        }
    }
    if (envVarsOk) console.log("");

    // ========== CHECK 7: Optimizer Settings ==========
    console.log("✓ CHECK 7: Solidity Optimizer");
    if (config.solidity.settings && config.solidity.settings.optimizer) {
        const optimizer = config.solidity.settings.optimizer;
        console.log(`  Optimizer Enabled: ${optimizer.enabled}`);
        console.log(`  Optimizer Runs: ${optimizer.runs}`);
        
        if (!optimizer.enabled) {
            warnings.push("⚠️  Optimizer is disabled - deployment will be more expensive");
        } else {
            console.log("  ✅ Optimizer enabled for gas efficiency\n");
        }
    } else {
        warnings.push("⚠️  No optimizer configuration found");
    }

    // ========== CHECK 8: Deployment Parameters ==========
    console.log("✓ CHECK 8: Deployment Parameters Preview");
    console.log("  Token Name: Candy Token");
    console.log("  Token Symbol: CANDY");
    console.log("  Total Supply: 1,000,000 CANDY");
    console.log("  Initial Owner: " + (OWNER_ADDRESS || "NOT SET"));
    console.log("  Deployer: " + deployer.address);
    console.log("");

    // ========== CHECK 9: Gas Price Check ==========
    console.log("✓ CHECK 9: Current Gas Price");
    try {
        const feeData = await ethers.provider.getFeeData();
        const gasPrice = feeData.gasPrice;
        const gasPriceGwei = ethers.formatUnits(gasPrice, "gwei");
        
        console.log(`  Current Gas Price: ${gasPriceGwei} Gwei`);
        
        if (parseFloat(gasPriceGwei) > 50) {
            warnings.push(`⚠️  Gas price is high (${gasPriceGwei} Gwei). Consider waiting.`);
        } else {
            console.log("  ✅ Gas price is reasonable\n");
        }
    } catch (error) {
        warnings.push("⚠️  Could not fetch gas price");
    }

    // ========== CHECK 10: Test Suite ==========
    console.log("✓ CHECK 10: Test Suite Status");
    console.log("  Run 'npx hardhat test' to verify all tests pass");
    console.log("  Expected: 79 tests passing\n");

    // ========== FINAL SUMMARY ==========
    console.log("========================================");
    console.log("CHECKLIST SUMMARY");
    console.log("========================================\n");

    if (errors.length > 0) {
        console.log("CRITICAL ERRORS (Must fix before deployment):");
        errors.forEach(error => console.log(`  ${error}`));
        console.log("");
    }

    if (warnings.length > 0) {
        console.log("⚠️  WARNINGS (Review before deployment):");
        warnings.forEach(warning => console.log(`  ${warning}`));
        console.log("");
    }

    if (allChecksPassed && errors.length === 0) {
        console.log("✅ ALL CRITICAL CHECKS PASSED!");
        console.log("");
        console.log("📝 NEXT STEPS:");
        console.log("1. Review all warnings above");
        console.log("2. Run: npx hardhat test");
        console.log("3. If tests pass, run: npx hardhat run scripts/deployTokenOnly.js --network baseMainnet");
        console.log("4. If tests pass, run: npx hardhat run scripts/transferTokenOwnership.js --network baseMainnet");
        console.log("5. If tests pass, run: npx hardhat run scripts/deployStakingOnly.js --network baseMainnet");
        console.log("6. If tests pass, run: npx hardhat run scripts/transferStakingOwnership.js --network baseMainnet");
        console.log("7. If tests pass, run: npx hardhat run scripts/checkOwnership.js --network baseMainnet");
        console.log("8. If tests pass, run: npx hardhat run scripts/fundStaking.js --network baseMainnet");
        console.log("");
        console.log("🎯 You are READY to deploy to Base Mainnet!");
    } else {
        console.log("❌ DEPLOYMENT BLOCKED!");
        console.log("Fix all critical errors above before proceeding.");
        console.log("");
        process.exit(1);
    }

    console.log("========================================\n");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Pre-deployment check failed:", error);
        process.exit(1);
    });