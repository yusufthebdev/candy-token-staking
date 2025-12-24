const hre = require("hardhat");

async function main() {
    const [owner] = await ethers.getSigners();
    
    const candyAddress = "0xfbdd89f3f3B9f49bD3B34768ad241841165C706f";
    const stakingAddress = "0x157eD2A2ede49a488c1704bDa4090Da072b978a0";

    const candy = await ethers.getContractAt("CANDYToken", candyAddress);

    // Send 50,000 CANDY to staking contract as reward pool
    const amount = ethers.parseUnits("50000", 18);
    console.log("Sending 50,000 CANDY to staking contract as rewards...");
    await (await candy.transfer(stakingAddress, amount)).wait();
    
    console.log("50,000 CANDY sent! Staking contract is now funded!");
    console.log("You can now stake and earn real rewards");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});