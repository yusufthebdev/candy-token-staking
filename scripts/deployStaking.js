const hre = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying staking contract with account:", deployer.address);

    // Your already-deployed CANDY token on Sepolia
    const candyTokenAddress = "0xfbdd89f3f3B9f49bD3B34768ad241841165C706f";

    // Deploy the staking contract
    const CandyStaking = await hre.ethers.getContractFactory("CandyStaking");
    const staking = await CandyStaking.deploy(candyTokenAddress, deployer.address);

    await staking.waitForDeployment();
    console.log("CandyStaking deployed to:", staking.target);

    console.log("NEXT STEPS:");
    console.log("1. Send some CANDY tokens to the staking contract so it can pay rewards");
    console.log("2. Approve the staking contract to spend your CANDY (for staking)");
    console.log("3. Frontend time!");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});