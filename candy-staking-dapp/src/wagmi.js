import { createConfig, http } from 'wagmi'
import { base } from 'wagmi/chains' // Base Mainnet
import { injected, walletConnect } from 'wagmi/connectors'

const projectId = '1bb563f4aa90658a4a1164fbf48e5366'
const baseRpc = import.meta.env.VITE_BASE_MAINNET_RPC_URL || 'https://base-mainnet.g.alchemy.com/v2/S_l8nOecdWEmGO8EtdEwI'

export const config = createConfig({
  chains: [base],
  connectors: [
    injected(),
    walletConnect({ projectId, showQrModal: true })
  ],
  transports: {
    [base.id]: http(baseRpc),
  },
})