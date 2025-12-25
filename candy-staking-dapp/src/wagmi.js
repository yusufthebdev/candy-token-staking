// src/wagmi.js
import { createConfig, http } from 'wagmi'
import { baseSepolia } from 'wagmi/chains' // ← CHANGED: Base Sepolia instead of Sepolia!
import { injected, walletConnect } from 'wagmi/connectors'

const projectId = '1bb563f4aa90658a4a1164fbf48e5366'  // ← your real WalletConnect ID

// Get RPC URL from environment or use default
const baseSepoliaRpc = import.meta.env.VITE_BASE_SEPOLIA_RPC_URL || 'https://young-wispy-slug.base-sepolia.quiknode.pro/f6eea1e22f6f0610c861c9a83838f38bcc5d1ea8/'

// ========== WAGMI CONFIGURATION ==========
// This tells Wagmi which blockchain networks to connect to
export const config = createConfig({
  // List of blockchain networks your dApp supports
  chains: [baseSepolia], // ← Base Sepolia Testnet (where your CANDY lives!)
  
  // Different ways people can connect their wallets
  connectors: [
    injected(),                                     // → MetaMask, Rabby, Coinbase Wallet (browser extensions)
    walletConnect({ projectId, showQrModal: true }) // → WalletConnect (scan QR with mobile wallets)
  ],
  
  // How to talk to each blockchain (RPC providers)
  transports: {
    [baseSepolia.id]: http(baseSepoliaRpc), // Use environment variable
  },
})