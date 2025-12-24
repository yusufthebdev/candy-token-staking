require("@nomicfoundation/hardhat-toolbox");
require("@nomicfoundation/hardhat-verify");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",

  networks: {
    baseSepolia: {
      url: process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org",
      chainId: 84532,
      accounts: [
        process.env.PRIVATE_KEY,
        process.env.ALICE_PRIVATE_KEY,
        process.env.BOB_PRIVATE_KEY
      ].filter(Boolean),
    },
  },

  // ✅ ETHERSCAN API V2 FORMAT 
  etherscan: {
    apiKey: process.env.BASESCAN_API_KEY || "placeholder",  // <-- V2 requires single string API key
    customChains: [
      {
        network: "baseSepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org"
        }
      }
    ]
  }
};
