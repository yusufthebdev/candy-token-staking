# 🍬 CANDY Token Staking Platform

A decentralized staking platform built on **Base Mainnet** that allows users to stake CANDY tokens and earn passive rewards over time.

## 🌟 Overview

This project consists of two main components:
1. **Smart Contracts**: ERC-20 token (CANDYToken) and a staking contract (CandyStaking)
2. **Frontend DApp**: React-based web interface for interacting with the contracts

### Portfolio Project Disclosure

This is a **demonstration project** designed to showcase smart contract development capabilities. While deployed to Base mainnet for professional demonstration, it is **not intended for production use with significant funds**.

## ✨ Features

### Smart Contracts
- **CANDYToken (ERC-20)**
  - Total Supply: 1,000,000 CANDY
  - Pausable transfers (emergency stop)
  - Blacklist functionality
  - ERC-2612 Permit (gasless approvals)
  - Ownable (admin controls)

- **CandyStaking**
  - Stake CANDY tokens to earn rewards
  - Reward rate: 0.0001 CANDY per second (approximately 8.64 CANDY per day per 1000 staked)
  - No lock-up period (withdraw anytime)
  - Owner-adjustable reward rates
  - Emergency token rescue function

### Frontend
**LIVE URL:** https://candy-token-staking.vercel.app/

- 🦊 MetaMask and WalletConnect integration
- 📊 Real-time balance updates
- 💰 Live reward tracking
- ⚡ One-click staking, claiming, and exiting
- 🔄 Network detection and switching
- 📱 Responsive design with Tailwind CSS
- 🎉 Confetti celebrations on successful stakes

## 📍 Contract Addresses (Base Mainnet)

| Contract | Address |
|----------|---------|
| **CANDYToken** | `0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8` |
| **CandyStaking** | `0x2bd2799c621Cf25b02B4A6403736EA2374eAA431` |

**🔗 Verify on BaseScan:**
- [Token Contract](https://basescan.org/address/0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8)
- [Staking Contract](https://basescan.org/address/0x2bd2799c621Cf25b02B4A6403736EA2374eAA431)

## 📁 Project Structure

```
erc20-candy/
├── contracts/
│   ├── CANDYToken.sol          # ERC-20 token contract
│   └── CandyStaking.sol        # Staking contract
├── test/
│   ├── CANDYTokentest.js       # Token contract tests
│   └── CANDYStakingtest.js     # Staking contract tests
├── scripts/
│   ├── preDeploymentCheck.js   # 🔍 Verify setup before deployment
│   ├── deployTokenOnly.js      # 🪙 Deploy CANDY token
│   ├── deployStakingOnly.js    # 🎯 Deploy staking contract
│   ├── transferTokenOwnership.js    # 🔐 Transfer token ownership
│   ├── transferStakingOwnership.js  # 🔐 Transfer staking ownership
│   ├── checkOwnership.js       # ✅ Verify ownership of both contracts
│   └── fundStaking.js          # 💰 Fund staking with rewards
├── candy-staking-dapp/         # Frontend application
│   ├── src/
│   │   ├── App.jsx             # Main application component
│   │   ├── wagmi.js            # Wagmi configuration
│   │   └── main.jsx            # React entry point
│   └── package.json            # Frontend dependencies
├── hardhat.config.js           # Hardhat configuration
├── package.json                # Project dependencies
└── .env                        # Environment variables
```

## 🔧 Prerequisites

- Node.js >= 16.0.0
- npm or yarn
- MetaMask browser extension
- Base Mainnet ETH (for gas fees)

## 📦 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd erc20-candy
```

### 2. Install Dependencies

Install smart contract dependencies:
```bash
npm install
```

Install frontend dependencies:
```bash
cd candy-staking-dapp
npm install
cd ..
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```env
# Deployer wallet private key (for deployments)
PRIVATE_KEY=your_deployer_private_key_here

# Owner wallet address (manages contracts after deployment)
OWNER_ADDRESS=your_owner_address_here

# Base Mainnet RPC URL
BASE_MAINNET_RPC_URL=https://mainnet.base.org

# BaseScan API key for contract verification
BASESCAN_API_KEY=your_basescan_api_key

# WalletConnect Project ID (for frontend)
VITE_WALLETCONNECT_PROJECT_ID=your_project_id

# Contract addresses (Base Mainnet)
VITE_CANDY_ADDRESS=0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8
VITE_STAKING_ADDRESS=0x2bd2799c621Cf25b02B4A6403736EA2374eAA431
VITE_CHAIN_ID=8453
```

## 🚀 Deployment Workflow

This project follows **security best practices** by separating deployer and owner roles:

- **Deployer Wallet**: Temporary wallet used only for deployment
- **Owner Wallet**: Secure wallet that manages contracts long-term

### Step-by-Step Deployment

#### 1️⃣ Pre-Deployment Check
```bash
npx hardhat run scripts/preDeploymentCheck.js --network baseMainnet
```
**What it does:** Validates environment setup, network connection, and wallet balance before deployment.

#### 2️⃣ Deploy Token
```bash
npx hardhat run scripts/deployTokenOnly.js --network baseMainnet
```
**What it does:** Deploys the CANDY ERC-20 token (deployer is initial owner).

#### 3️⃣ Transfer Token Ownership
```bash
npx hardhat run scripts/transferTokenOwnership.js --network baseMainnet
```
**What it does:** Transfers token ownership from deployer to owner wallet (one-step with `Ownable`).

#### 4️⃣ Deploy Staking Contract
```bash
npx hardhat run scripts/deployStakingOnly.js --network baseMainnet
```
**What it does:** Deploys the CandyStaking contract (deployer is initial owner).

#### 5️⃣ Transfer Staking Ownership
```bash
npx hardhat run scripts/transferStakingOwnership.js --network baseMainnet
```
**What it does:** Transfers staking ownership from deployer to owner wallet.

#### 6️⃣ Verify Ownership
```bash
npx hardhat run scripts/checkOwnership.js --network baseMainnet
```
**What it does:** Verifies both token and staking contracts are owned by the correct address.

#### 7️⃣ Fund Staking Contract
```bash
npx hardhat run scripts/fundStaking.js --network baseMainnet
```
**What it does:** Transfers CANDY tokens to the staking contract for reward distribution.

**switch deployer private address to new owner private address in .env**

### 🔐 Security Note

**Why separate deployer and owner?**
- If deployer wallet is compromised during deployment, owner wallet stays safe
- Professional standard for production deployments
- Clear separation of deployment operations vs ongoing management
- DO NOT FORGET TO SWITCH DEPLOYER PRIVATE ADDRESS TO NEW OWNER PRIVATE ADDRESS IN YOUR ENV

## 🛠️ Smart Contract Development

### Compile Contracts

```bash
npx hardhat compile
```

### Run Tests

Run all tests:
```bash
npx hardhat test
```

Run tests with coverage:
```bash
npx hardhat coverage
```

Expected output: 100% statement coverage, 84% branch coverage

### Verify Contracts on BaseScan

Verify CANDYToken:
```bash
npx hardhat verify --network baseMainnet 0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8
```

Verify CandyStaking:
```bash
npx hardhat verify --network baseMainnet 0x2bd2799c621Cf25b02B4A6403736EA2374eAA431 0xf6682Cf868a238Adb318E88aC5cF1C3c8175dAc8
```

## 💻 Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd candy-staking-dapp
```

### 2. Configure for Base Mainnet

The frontend is configured to work exclusively with **Base Mainnet** (Chain ID: 8453).

**wagmi.js** configuration:
```javascript
import { base } from 'wagmi/chains' // Base Mainnet only

export const config = createConfig({
  chains: [base],
  transports: {
    [base.id]: http('https://mainnet.base.org'),
  },
})
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### 4. Build for Production

```bash
npm run build
```

Built files will be in the `dist/` directory.

## 🎮 Using the DApp

### 1. Connect Wallet

- Click "🦊 MetaMask" or "🔗 WalletConnect" button
- Approve the connection
- 📱 **Mobile users:** Open the URL in your wallet's built-in browser for best experience

### 2. Switch to Base Mainnet

If you're on the wrong network, the DApp will display a warning with a "🔄 Switch to Base Mainnet" button.

### 3. Get CANDY Tokens

- Purchase CANDY on Base Mainnet DEXs
- Contact project owner for tokens
- **⚠️ Start with small test amounts**

### 4. Stake Tokens

- Enter the amount of CANDY you want to stake
- Click "🍭 STAKE CANDY"
- Approve **2 transactions** in MetaMask:
  1. Approval transaction (allows staking contract to access your tokens)
  2. Stake transaction (locks your tokens)
- 🎉 Confetti celebration on success!

### 5. Monitor Rewards

Your rewards update in real-time on the dashboard. Current reward rate: **~8.64 CANDY per day per 1000 CANDY staked**.

### 6. Claim Rewards

- Click "🎁 Claim Rewards" to collect earned rewards without unstaking
- Approve the transaction in MetaMask

### 7. Exit

- Click "🚪 Exit All" to unstake all tokens and claim all rewards in one transaction
- Approve the transaction in MetaMask

## 🧪 Testing Guide

### Smart Contract Tests

The test suite covers:

**CANDYToken Tests (36 tests)**
- ✅ Deployment verification
- ✅ Transfer functionality
- ✅ Allowances and approvals
- ✅ Pausable features
- ✅ Blacklist functionality
- ✅ ERC-2612 Permit (gasless approvals)
- ✅ Ownership management
- ✅ Integration scenarios

**CandyStaking Tests (43 tests)**
- ✅ Deployment verification
- ✅ Staking and withdrawing
- ✅ Reward calculations
- ✅ Reward claiming
- ✅ Exit functionality
- ✅ Owner functions
- ✅ Reentrancy protection
- ✅ Edge cases

Run specific test files:
```bash
npx hardhat test test/CANDYTokentest.js
npx hardhat test test/CANDYStakingtest.js
```

## 🏗️ Architecture

### Smart Contracts

**CANDYToken.sol**
- Inherits: ERC20, ERC20Permit, Pausable, Ownable
- Implements additional security features (pause, blacklist)
- Uses OpenZeppelin v5.4.0 contracts

**CandyStaking.sol**
- Inherits: ReentrancyGuard, Ownable
- Implements proportional reward distribution
- Uses lazy update pattern for gas efficiency
- Allows owner to adjust reward rates

### Frontend Stack

- **React 19**: UI framework
- **Vite**: Build tool and dev server
- **Wagmi 3.0**: Ethereum React hooks
- **Viem 2.40**: Ethereum utilities
- **TailwindCSS 3.4**: Styling
- **Canvas Confetti**: 🎉 Celebration effects

### Wagmi Configuration

The frontend is configured to work exclusively with **Base Mainnet**:

```javascript
chains: [base]
transports: {
  [base.id]: http('https://mainnet.base.org')
}
```

## 🔒 Security Considerations

### Smart Contracts
- ✅ All contracts audited through comprehensive test suite (79 passing tests)
- ✅ ReentrancyGuard on all state-changing functions
- ✅ SafeERC20 for token transfers
- ✅ Owner-only administrative functions
- ✅ Emergency pause and rescue mechanisms

### Frontend
- ✅ Private keys never exposed in frontend code
- ✅ All transactions require user approval
- ✅ Network verification before operations
- ✅ Error handling for failed transactions

### Deployment Security
- ✅ Separate deployer and owner wallets
- ✅ Ownership transferred after deployment
- ✅ Verification scripts to confirm correct ownership

## 🔧 Troubleshooting

### Frontend shows 0 balance

**Solution**: Ensure you're connected to **Base Mainnet** (Chain ID: 8453). The DApp will show a warning and provide a switch button if you're on the wrong network.

### Transactions failing

**Possible causes**:
1. Insufficient ETH for gas fees
2. Wrong network selected
3. Contract not approved

**Solutions**:
1. Get more Base Mainnet ETH
2. Switch to Base Mainnet network
3. Ensure approval transaction completed before staking

### Rewards not updating

**Solution**: Rewards update every 2 seconds. If still not updating, refresh the page. The blockchain maintains accurate records even if the UI has issues.

## 💰 Gas Report

Approximate gas costs on Base Mainnet:

| Operation | Gas Cost |
|-----------|----------|
| Deploy CANDYToken | ~2,000,000 |
| Deploy CandyStaking | ~1,500,000 |
| Stake tokens | ~100,000 |
| Claim rewards | ~50,000 |
| Exit (unstake + claim) | ~120,000 |

### Gas Optimization Results

**Deployment Savings:**
- CANDYToken: 103,788 gas saved (4.5% reduction)
- CandyStaking: 65,279 gas saved (4.2% reduction)
- **Total: 169,067 gas saved on deployment** ⚡

**Runtime Savings (Average):**
- stake(): 447 gas saved (0.4%)
- withdraw(): 1,893 gas saved (1.5%)
- getReward(): 1,529 gas saved (1.4%)
- setRewardRate(): 3,361 gas saved (7.7%)

**Techniques Used:**
1. Custom errors instead of require strings
2. Storage variable packing (uint128)
3. Unchecked arithmetic for overflow-safe operations


**🔗 Links:**
- **Live Demo:** https://candy-token-staking.vercel.app/
- **Repository:** https://gitlab.com/yusufthebdev/candy-token-staking
- **Developer:** Yusuf
- **Twitter/X:** @yusufthebdev