// This loads Hardhat magic (blockchain superpowers)
const hre = require("hardhat");

async function main() {
  // Ask Hardhat to give us the "blueprint" of the CANDYToken contract
  // Think of this like getting a mold that can create the candy token machine
  const Token = await hre.ethers.getContractFactory("CANDYToken");

  console.log("Deploying CANDYToken... 🍬");

  // Create (deploy) the CANDYToken contract on the blockchain
  const token = await Token.deploy();

  // Wait until the contract is fully deployed
  await token.waitForDeployment();

  // Print where the token lives on the blockchain
  console.log("CANDYToken deployed at:", await token.getAddress());
}

// If something breaks, show it
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
