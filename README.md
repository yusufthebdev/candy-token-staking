# CANDY Token Staking Platform

A decentralized staking platform built on Base Sepolia testnet that allows users to stake CANDY tokens and earn passive rewards over time.

## Overview

This project consists of two main components:
1. **Smart Contracts**: ERC-20 token (CANDYToken) and a staking contract (CandyStaking)
2. **Frontend DApp**: React-based web interface for interacting with the contracts

## Features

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
LIVE URL demo on VERCEL: https://candy-token-staking.vercel.app/
- MetaMask and WalletConnect integration
- Real-time balance updates
- Live reward tracking
- One-click staking, claiming, and exiting
- Network detection and switching
- Responsive design with Tailwind CSS

## Contract Addresses (Base Sepolia)

| Contract | Address |
|----------|---------|
| CANDYToken | `0xfbdd89f3f3B9f49bD3B34768ad241841165C706f` |
| CandyStaking | `0x157eD2A2ede49a488c1704bDa4090Da072b978a0` |

## Project Structure

```
erc20-candy/
├── contracts/
│   ├── CANDYToken.sol          # ERC-20 token contract
│   └── CandyStaking.sol        # Staking contract
├── test/
│   ├── CANDYTokentest.js       # Token contract tests
│   └── CANDYStakingtest.js     # Staking contract tests
├── scripts/
│   ├── CANDYTokendeploy.js     # Deploy token
│   ├── deployStaking.js        # Deploy staking contract
│   └── fundStaking.js          # Fund staking contract with rewards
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

## Prerequisites

- Node.js >= 16.0.0
- npm or yarn
- MetaMask browser extension
- Base Sepolia testnet ETH (for gas fees)

## Installation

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
# Your wallet private key (DO NOT SHARE OR COMMIT)
PRIVATE_KEY=your_private_key_here

# Additional test accounts (optional)
ALICE_PRIVATE_KEY=alice_private_key
BOB_PRIVATE_KEY=bob_private_key

# Base Sepolia RPC URL
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# BaseScan API key for contract verification
BASESCAN_API_KEY=your_basescan_api_key

# WalletConnect Project ID (for frontend)
VITE_WALLETCONNECT_PROJECT_ID=your_project_id
```

## Smart Contract Development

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

### Deploy Contracts

Deploy CANDYToken to Base Sepolia:
```bash
npx hardhat run scripts/CANDYTokendeploy.js --network baseSepolia
```

Deploy CandyStaking contract:
```bash
npx hardhat run scripts/deployStaking.js --network baseSepolia
```

Fund the staking contract with rewards:
```bash
npx hardhat run scripts/fundStaking.js --network baseSepolia
```

### Verify Contracts on BaseScan

Verify CANDYToken:
```bash
npx hardhat verify --network baseSepolia <TOKEN_ADDRESS>
```

Verify CandyStaking:
```bash
npx hardhat verify --network baseSepolia <STAKING_ADDRESS> <TOKEN_ADDRESS> <OWNER_ADDRESS>
```

## Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd candy-staking-dapp
```

### 2. Configure WalletConnect

Update `src/wagmi.js` with your WalletConnect Project ID:

```javascript
const projectId = 'your_walletconnect_project_id'
```

Get a free Project ID at: https://cloud.walletconnect.com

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

## Using the DApp

### 1. Connect Wallet

- Click "Connect Wallet" button
- Select MetaMask or WalletConnect
- Approve the connection

### 2. Switch to Base Sepolia

If you're on the wrong network, the DApp will display a warning with a "Switch to Base Sepolia" button.

### 3. Get Test Tokens

- Get Base Sepolia ETH from: https://www.coinbase.com/faucets/base-ethereum-goerli-faucet
- Contact the project owner for CANDY tokens

### 4. Stake Tokens

- Enter the amount of CANDY you want to stake
- Click "STAKE CANDY"
- Approve the transaction in MetaMask (2 transactions required: approval + stake)
- Wait for confirmation

### 5. Monitor Rewards

Your rewards will update in real-time on the dashboard. Current reward rate: ~8.64 CANDY per day per 1000 CANDY staked.

### 6. Claim Rewards

- Click "Claim Rewards" to collect earned rewards without unstaking
- Approve the transaction in MetaMask

### 7. Exit

- Click "Exit All" to unstake all tokens and claim all rewards in one transaction
- Approve the transaction in MetaMask

## Testing Guide

### Smart Contract Tests

The test suite covers:

**CANDYToken Tests (36 tests)**
- Deployment verification
- Transfer functionality
- Allowances and approvals
- Pausable features
- Blacklist functionality
- ERC-2612 Permit (gasless approvals)
- Ownership management
- Integration scenarios

**CandyStaking Tests (43 tests)**
- Deployment verification
- Staking and withdrawing
- Reward calculations
- Reward claiming
- Exit functionality
- Owner functions
- Reentrancy protection
- Edge cases

Run specific test files:
```bash
npx hardhat test test/CANDYTokentest.js
npx hardhat test test/CANDYStakingtest.js
```

## Architecture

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
- **Canvas Confetti**: Celebration effects

### Wagmi Configuration

The frontend is configured to work exclusively with Base Sepolia:

```javascript
chains: [baseSepolia]
transports: {
  [baseSepolia.id]: http()
}
```

## Security Considerations

### Smart Contracts
- All contracts audited through comprehensive test suite
- ReentrancyGuard on all state-changing functions
- SafeERC20 for token transfers
- Owner-only administrative functions
- Emergency pause and rescue mechanisms

### Frontend
- Private keys never exposed in frontend code
- All transactions require user approval
- Network verification before operations
- Error handling for failed transactions

## Troubleshooting

### Frontend shows 0 balance

**Solution**: Ensure you're connected to Base Sepolia testnet. The DApp will show a warning and provide a switch button if you're on the wrong network.

### Transactions failing

**Possible causes**:
1. Insufficient ETH for gas fees
2. Wrong network selected
3. Contract not approved

**Solutions**:
1. Get more Base Sepolia ETH from faucet
2. Switch to Base Sepolia network
3. Ensure approval transaction completed before staking

### Rewards not updating

**Solution**: Rewards update every 2 seconds. If still not updating, refresh the page. The blockchain maintains accurate records even if the UI has issues.

## Development Workflow

### Adding Features

1. Write contract code in `contracts/`
2. Add tests in `test/`
3. Run tests: `npx hardhat test`
4. Deploy to testnet: `npx hardhat run scripts/deploy.js --network baseSepolia`
5. Update frontend contract addresses in `candy-staking-dapp/src/App.jsx`
6. Test in frontend

### Code Quality

Run linter on frontend:
```bash
cd candy-staking-dapp
npm run lint
```

Check test coverage:
```bash
npx hardhat coverage
```

## Gas Report

Approximate gas costs on Base Sepolia:

| Operation | Gas Cost |
|-----------|----------|
| Deploy CANDYToken | ~2,000,000 |
| Deploy CandyStaking | ~1,500,000 |
| Stake tokens | ~100,000 |
| Claim rewards | ~50,000 |
| Exit (unstake + claim) | ~120,000 |

## Gas Optimization

The contracts have been optimized for reduced gas costs while maintaining full security and functionality.

## Security

### Portfolio Project Disclosure

This is a **demonstration project** designed to showcase smart contract development capabilities. While deployed to Base mainnet for professional demonstration, it is **not intended for production use with significant funds**.

### Security Audit Status

- **Self-Audit:** Completed with comprehensive findings documentation
- **Test Coverage:** 100% statements, 84% branches, 79 passing tests
- **Professional Audit:** Not conducted (appropriate for portfolio projects)

For detailed security considerations and known limitations, see [SECURITY.md](./SECURITY.md).

### Key Security Features

- Reentrancy protection on all state-changing functions
- OpenZeppelin v5.4.0 battle-tested contracts
- Custom errors for gas efficiency
- Comprehensive test coverage
- Gas-optimized with safety preserved

### Known Considerations

The following are acknowledged design considerations documented in [SECURITY.md](./SECURITY.md):

1. **Owner Centralization** - Single owner has pause and blacklist controls (production would use multi-sig)
2. **Reward Pool Management** - Requires manual monitoring (production would have automated alerts)
3. **No Professional Audit** - Self-audited only (production requires third-party audit)

These considerations are intentionally documented to demonstrate security awareness and professional transparency.

### Production Deployment Recommendations

If deploying for real use:
- Implement multi-signature wallet for owner
- Conduct professional security audit ($10k-$30k)
- Set up automated monitoring and alerts
- Implement timelock for critical operations
- Create bug bounty program
- See [SECURITY.md](./SECURITY.md) for complete checklist

### Responsible Use

**Use small test amounts only.** This project demonstrates technical capability and security awareness, not production-ready financial infrastructure.

### Results Summary

**Deployment Savings:**
- CANDYToken: 103,788 gas saved (4.5% reduction)
- CandyStaking: 65,279 gas saved (4.2% reduction)
- Total: 169,067 gas saved on deployment

**Runtime Savings (Average):**
- stake(): 447 gas saved (0.4%)
- withdraw(): 1,893 gas saved (1.5%)
- getReward(): 1,529 gas saved (1.4%)
- setRewardRate(): 3,361 gas saved (7.7%)

**Techniques Used:**
1. Custom errors instead of require strings
2. Storage variable packing (uint128)
3. Unchecked arithmetic for overflow-safe operations

## Future Enhancements

- Lock-up periods with bonus rewards
- Multiple reward tokens
- Governance features
- NFT staking integration
- Analytics dashboard
- Mobile app

## Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new features
4. Ensure all tests pass
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review test files for usage examples

## Acknowledgments

- OpenZeppelin for secure contract libraries
- Wagmi team for excellent React hooks
- Base team for the L2 infrastructure
- Hardhat for development tools