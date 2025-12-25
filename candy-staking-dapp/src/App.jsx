// These are magic tools we borrowed from wagmi (the wallet connector)
import { 
  useAccount,           // → "Who is visiting my candy shop right now?"
  useConnect,           // → "Let people walk in with their wallet"
  useDisconnect,        // → "Let people leave the shop"
  useReadContract,      // → "Ask the blockchain questions"
  useWriteContract,     // → "Tell the blockchain to do something"
  useWaitForTransactionReceipt, // → "Wait for the magic to finish"
  useChainId,           // → "What network are we on?"
  useSwitchChain        // → "Switch to the right network"
} from 'wagmi'
import { useState, useEffect } from 'react'  // React's memory and timer
import { parseEther, formatEther } from 'viem' // Convert normal numbers ↔ blockchain numbers
import confetti from 'canvas-confetti'       // This makes candy explosion when you stake!

// YOUR TWO MAGIC ADDRESSES (never change these!)
const CANDY_ADDRESS = import.meta.env.VITE_CANDY_ADDRESS || "0xfbdd89f3f3B9f49bD3B34768ad241841165C706f";
const STAKING_ADDRESS = import.meta.env.VITE_STAKING_ADDRESS || "0x157eD2A2ede49a488c1704bDa4090Da072b978a0";

// BASE SEPOLIA CHAIN ID - This is CRITICAL!
const REQUIRED_CHAIN_ID = 84532;

// These are cheat sheets so we can talk to your contracts
// We only include the functions we actually use (makes it faster!)
const TOKEN_ABI = [
  { name: "approve", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable", type: "function" },
  { name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" }
]

const STAKING_ABI = [
  { name: "stake", inputs: [{ type: "uint256" }], stateMutability: "nonpayable", type: "function" },
  { name: "getReward", inputs: [], stateMutability: "nonpayable", type: "function" },
  { name: "exit", inputs: [], stateMutability: "nonpayable", type: "function" },
  { name: "earned", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" },
  { name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" },
  { name: "totalStaked", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" }
]

export default function App() {
  // ========== WHO IS CONNECTED? ==========
  // This tells us who's logged in and if they're connected
  const { address, isConnected } = useAccount()  
  
  // Check what network the user is on
  const chainId = useChainId()
  const { switchChain } = useSwitchChain()
  
  // Is user on the wrong network?
  const isWrongNetwork = isConnected && chainId !== REQUIRED_CHAIN_ID
  
  // These are the login/logout buttons
  const { connect, connectors } = useConnect()   // → For logging in
  const { disconnect } = useDisconnect()          // → For logging out
  
  // ========== STATE (MEMORY) ==========
  // This remembers what the user types in the stake box
  const [amount, setAmount] = useState('')
  
  // This tracks which action we're doing (so we know what to do after approval)
  const [pendingAction, setPendingAction] = useState(null) // null, 'stake', 'claim', 'exit'
  
  // This remembers the hash of the approval transaction
  const [approvalHash, setApprovalHash] = useState(null)

  // ========== AUTO-SWITCH TO BASE SEPOLIA ON CONNECT ==========
  // This automatically switches the user to Base Sepolia when they connect
  useEffect(() => {
    if (isConnected && chainId !== REQUIRED_CHAIN_ID) {
      console.log(`⚠️ Wrong network detected! Current: ${chainId}, Required: ${REQUIRED_CHAIN_ID}`)
      console.log("🔄 Auto-switching to Base Sepolia...")
      
      // Wait a moment then auto-switch
      const timer = setTimeout(() => {
        switchChain({ chainId: REQUIRED_CHAIN_ID })
      }, 500)
      
      return () => clearTimeout(timer)
    }
  }, [isConnected, chainId, switchChain])

  // ========== READ DATA FROM BLOCKCHAIN (ASKING QUESTIONS) ==========
  // These hooks ask the blockchain questions and remember the answers
  // They automatically refresh every few seconds!
  
  // How much candy is in your wallet?
  const { data: walletBal, refetch: refetchWallet, isError: walletError, error: walletErrorMsg } = useReadContract({
    address: CANDY_ADDRESS, 
    abi: TOKEN_ABI, 
    functionName: 'balanceOf', 
    args: [address], 
    enabled: !!address && !isWrongNetwork, // Only read when on correct network
    chainId: REQUIRED_CHAIN_ID, // ← FORCE Base Sepolia network!
    query: {
      refetchInterval: 3000, // Refresh every 3 seconds
    }
  })
  
  // Log any errors for debugging
  useEffect(() => {
    if (walletError) {
      console.error("Wallet balance error:", walletErrorMsg)
    }
  }, [walletError, walletErrorMsg])
  
  // How much candy did you lock in the staking machine?
  const { data: staked, refetch: refetchStaked } = useReadContract({
    address: STAKING_ADDRESS, 
    abi: STAKING_ABI, 
    functionName: 'balanceOf', 
    args: [address], 
    enabled: !!address && !isWrongNetwork,
    chainId: REQUIRED_CHAIN_ID, // ← FORCE Base Sepolia network!
    query: {
      refetchInterval: 3000, // Refresh every 3 seconds
    }
  })
  
  // How much free candy did the machine make for you?
  const { data: rewards, refetch: refetchRewards } = useReadContract({
    address: STAKING_ADDRESS, 
    abi: STAKING_ABI, 
    functionName: 'earned', 
    args: [address], 
    enabled: !!address && !isWrongNetwork,
    chainId: REQUIRED_CHAIN_ID, // ← FORCE Base Sepolia network!
    query: {
      refetchInterval: 2000, // Refresh every 2 seconds (rewards grow fast!)
    }
  })
  
  // How much candy is everyone locking in total?
  const { data: totalStaked, refetch: refetchTotal } = useReadContract({
    address: STAKING_ADDRESS, 
    abi: STAKING_ABI, 
    functionName: 'totalStaked',
    enabled: !isWrongNetwork,
    chainId: REQUIRED_CHAIN_ID, // ← FORCE Base Sepolia network!
    query: {
      refetchInterval: 5000, // Refresh every 5 seconds
    }
  })

  // ========== WRITE TO BLOCKCHAIN (SENDING COMMANDS) ==========
  // This is the magic wand that sends transactions
  const { writeContract, data: hash, isPending, reset } = useWriteContract({
    mutation: {
      onError: (error) => {
        console.error("Transaction error:", error)
        // Check if it's a network mismatch error
        if (error.message?.includes('chain')) {
          alert('❌ Wrong Network! Please switch to Base Sepolia in MetaMask.')
        }
      }
    }
  })
  
  // This waits for the APPROVAL transaction to finish
  const { isLoading: confirmingApproval, isSuccess: approvalConfirmed } = useWaitForTransactionReceipt({ 
    hash: approvalHash,
    chainId: REQUIRED_CHAIN_ID,
  })
  
  // This waits for the MAIN transaction (stake/claim/exit) to finish
  const { isLoading: confirming, isSuccess: confirmed } = useWaitForTransactionReceipt({ 
    hash: pendingAction === 'stake' && approvalHash ? null : hash, // Don't watch approval hash for stake
    chainId: REQUIRED_CHAIN_ID,
  })

  // ========== CANDY EXPLOSION EFFECT ==========
  // This throws colorful candy everywhere when you stake!
  const fireConfetti = () => {
    confetti({
      particleCount: 150,                                 // → 150 pieces of candy
      spread: 70,                                         // → how wide they fly
      origin: { y: 0.6 },                                 // → from middle of screen
      colors: ['#FF69B4', '#00FFFF', '#FFD700', '#FF4500', '#8A2BE2'] // → rainbow candy!
    })
  }

  // ========== REFRESH ALL DATA FUNCTION ==========
  // Call this after every successful transaction to update all numbers
  const refreshAllData = () => {
    console.log("🔄 Starting data refresh...")
    console.log("Current balances before refresh:", {
      wallet: walletBal ? formatEther(walletBal) : '0',
      staked: staked ? formatEther(staked) : '0',
      rewards: rewards ? formatEther(rewards) : '0'
    })
    
    // Immediate refresh
    refetchWallet?.()
    refetchStaked?.()
    refetchRewards?.()
    refetchTotal?.()
    
    // Second refresh after 1 second
    setTimeout(() => {
      console.log("🔄 Second refresh wave...")
      refetchWallet?.()
      refetchStaked?.()
      refetchRewards?.()
      refetchTotal?.()
    }, 1000)
    
    // Third refresh after 3 seconds (blockchain fully settled)
    setTimeout(() => {
      console.log("🔄 Final refresh wave...")
      refetchWallet?.()
      refetchStaked?.()
      refetchRewards?.()
      refetchTotal?.()
      console.log("✅ All refreshes complete")
      
      // Log final balances
      setTimeout(() => {
        console.log("Current balances after refresh:", {
          wallet: walletBal ? formatEther(walletBal) : '0',
          staked: staked ? formatEther(staked) : '0',
          rewards: rewards ? formatEther(rewards) : '0'
        })
      }, 500)
    }, 3000)
  }

  // ========== NETWORK CHECK BEFORE TRANSACTIONS ==========
  const checkNetworkBeforeAction = async () => {
    if (chainId !== REQUIRED_CHAIN_ID) {
      console.log(`⚠️ Wrong network: ${chainId}, switching to ${REQUIRED_CHAIN_ID}...`)
      try {
        await switchChain({ chainId: REQUIRED_CHAIN_ID })
        
        // Wait for the network switch to complete
        return new Promise((resolve) => {
          let attempts = 0
          const checkInterval = setInterval(() => {
            attempts++
            console.log(`Checking network... attempt ${attempts}`)
            
            // Check if we're on the correct network now
            // Note: chainId won't update immediately, so we give it time
            if (attempts >= 10) {
              clearInterval(checkInterval)
              console.log("Network switch timeout - proceeding anyway")
              resolve(true)
            }
          }, 500)
          
          // Also resolve after 3 seconds regardless
          setTimeout(() => {
            clearInterval(checkInterval)
            console.log("Network switch completed (timeout)")
            resolve(true)
          }, 3000)
        })
      } catch (error) {
        console.error("Failed to switch network:", error)
        alert("❌ Please manually switch to Base Sepolia in your wallet")
        return false
      }
    }
    return true
  }

  // ========== STAKING FUNCTION (2-STEP PROCESS) ==========
  // Step 1: Approve the staking contract to take your candy
  // Step 2: Actually stake the candy (happens automatically after approval)
  const stakeCandy = async () => {
    if (!amount || Number(amount) <= 0) {
      alert("Please enter an amount to stake!")
      return
    }
    
    // Check network first
    if (chainId !== REQUIRED_CHAIN_ID) {
      alert(`❌ Wrong Network!\n\nYou're on Chain ${chainId}\nPlease switch to Base Sepolia (Chain ${REQUIRED_CHAIN_ID})\n\nClick the "Switch to Base Sepolia" button above!`)
      return
    }
    
    // Reset states
    setPendingAction('stake')
    setApprovalHash(null)
    reset() // Reset writeContract
    
    try {
      // Step 1: Ask user to approve the staking contract
      writeContract({
        address: CANDY_ADDRESS,
        abi: TOKEN_ABI,
        functionName: 'approve',
        args: [STAKING_ADDRESS, parseEther(amount)],
        chainId: REQUIRED_CHAIN_ID, // ← Force correct network
      }, {
        onSuccess: (txHash) => {
          console.log("Approval transaction sent:", txHash)
          setApprovalHash(txHash) // Save approval hash
        },
        onError: (error) => {
          console.error("Approval failed:", error)
          setPendingAction(null)
          alert("Approval failed. Please try again.")
        }
      })
    } catch (error) {
      console.error("Error during approval:", error)
      setPendingAction(null)
    }
  }

  // ========== CLAIM REWARDS FUNCTION ==========
  // This collects your earned candy without unstaking
  const claimRewards = async () => {
    // Check network first
    if (chainId !== REQUIRED_CHAIN_ID) {
      alert(`❌ Wrong Network!\n\nYou're on Chain ${chainId}\nPlease switch to Base Sepolia (Chain ${REQUIRED_CHAIN_ID})\n\nClick the "Switch to Base Sepolia" button above!`)
      return
    }
    
    setPendingAction('claim')
    reset() // Reset writeContract state
    try {
      writeContract({
        address: STAKING_ADDRESS,
        abi: STAKING_ABI,
        functionName: 'getReward',
        chainId: REQUIRED_CHAIN_ID, // ← Force correct network
      }, {
        onSuccess: () => {
          console.log("Claim transaction sent")
        },
        onError: (error) => {
          console.error("Claim failed:", error)
          setPendingAction(null)
        }
      })
    } catch (error) {
      console.error("Error during claim:", error)
      setPendingAction(null)
    }
  }

  // ========== EXIT FUNCTION ==========
  // This unstakes everything AND claims all rewards in one transaction!
  const exitAll = async () => {
    // Check network first
    if (chainId !== REQUIRED_CHAIN_ID) {
      alert(`❌ Wrong Network!\n\nYou're on Chain ${chainId}\nPlease switch to Base Sepolia (Chain ${REQUIRED_CHAIN_ID})\n\nClick the "Switch to Base Sepolia" button above!`)
      return
    }
    
    setPendingAction('exit')
    reset() // Reset writeContract state
    try {
      writeContract({
        address: STAKING_ADDRESS,
        abi: STAKING_ABI,
        functionName: 'exit',
        chainId: REQUIRED_CHAIN_ID, // ← Force correct network
      }, {
        onSuccess: () => {
          console.log("Exit transaction sent")
        },
        onError: (error) => {
          console.error("Exit failed:", error)
          setPendingAction(null)
        }
      })
    } catch (error) {
      console.error("Error during exit:", error)
      setPendingAction(null)
    }
  }

  // ========== WATCH FOR APPROVAL CONFIRMATION ==========
  // When approval is confirmed, automatically stake
  useEffect(() => {
    if (approvalConfirmed && approvalHash && pendingAction === 'stake') {
      console.log("Approval confirmed! Now staking...")
      
      // Wait a moment then stake
      setTimeout(() => {
        writeContract({
          address: STAKING_ADDRESS,
          abi: STAKING_ABI,
          functionName: 'stake',
          args: [parseEther(amount)],
          chainId: REQUIRED_CHAIN_ID, // ← Force correct network
        }, {
          onSuccess: (txHash) => {
            console.log("Stake transaction sent:", txHash)
            setAmount('') // Clear input
            setTimeout(fireConfetti, 1000) // Throw candy!
          },
          onError: (error) => {
            console.error("Stake failed:", error)
            alert("Staking failed. Please try again.")
          }
        })
        
        // Reset approval tracking
        setApprovalHash(null)
      }, 1500)
    }
  }, [approvalConfirmed, approvalHash, pendingAction, amount])

  // ========== WATCH FOR TRANSACTION SUCCESS ==========
  // When stake/claim/exit is confirmed, refresh data and reset
  useEffect(() => {
    console.log("Transaction status:", { confirmed, hash, pendingAction, approvalHash })
    
    if (confirmed && hash) {
      console.log("✅ Transaction confirmed! Hash:", hash)
      console.log("Pending action:", pendingAction)
      
      // Force immediate refresh
      refreshAllData()
      
      // Refresh again after a delay (blockchain needs time to settle)
      setTimeout(() => {
        console.log("Running delayed refresh...")
        refreshAllData()
      }, 2000)
      
      // Reset pending action
      if (pendingAction !== 'stake') {
        console.log("Resetting pending action from:", pendingAction)
        setPendingAction(null)
      }
      
      // Show success message
      if (pendingAction === 'claim') {
        console.log("✅ Rewards claimed successfully!")
      } else if (pendingAction === 'exit') {
        console.log("✅ Exited successfully!")
      }
    }
    
    // For stake confirmation (after approval completes)
    if (confirmed && hash && pendingAction === 'stake' && !approvalHash) {
      console.log("✅ Stake confirmed! Refreshing data...")
      
      // Force immediate refresh
      refreshAllData()
      
      // Refresh again after a delay
      setTimeout(() => {
        console.log("Running delayed stake refresh...")
        refreshAllData()
      }, 2000)
      
      setPendingAction(null)
    }
  }, [confirmed, hash, pendingAction, approvalHash])

  return (
    <>
      {/* MAIN CANDY SHOP BACKGROUND */}
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-800 to-purple-900 relative justify-center">
        <div className="w-full max-w-5xl px-6 pb-60"></div>
        <div className="absolute inset-0 bg-black/20 backdrop-blur-3xl" /> {/* foggy glass effect */}

        <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 text-white">
          {/* ========== HEADER WITH LOGOUT BUTTON ========== */}
          <div className="flex justify-between items-center mb-12">
            {/* MASSIVE TITLE */}
            <h1 className="text-6xl md:text-8xl font-black bg-gradient-to-r from-orange-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl">
              CANDY STAKING
            </h1>
            
            {/* LOGOUT BUTTON (only shows when connected) */}
            {isConnected && (
              <button
                onClick={() => disconnect()}
                className="px-8 py-4 bg-red-500/80 backdrop-blur-md hover:bg-red-600 rounded-2xl text-2xl font-bold transition transform hover:scale-105 shadow-xl"
              >
                🚪 Logout
              </button>
            )}
          </div>

          {/* LIVELY SUBTITLE */}
          <div className="inline-block bg-black/70 backdrop-blur-md rounded-2xl px-10 py-5 mt-8">
            <p className="text-3xl md:text-4xl font-bold text-orange-400 tracking-wider animate-pulse">
              Stake CANDY → Earn More CANDY Forever
            </p>
          </div>

          {/* ========== WRONG NETWORK WARNING ========== */}
          {isWrongNetwork && (
            <div className="mt-8 bg-red-500/30 border-4 border-red-500 backdrop-blur-xl rounded-3xl p-10 animate-pulse shadow-2xl">
              <p className="text-5xl font-bold text-red-200 mb-4 text-center">
                🚨 WRONG NETWORK! 🚨
              </p>
              <p className="text-3xl text-white mb-3 text-center">
                You're currently on: <strong className="text-yellow-300">{chainId === 8453 ? 'Base Mainnet' : `Chain ${chainId}`}</strong>
              </p>
              <p className="text-3xl text-white mb-8 text-center">
                You need to be on: <strong className="text-green-300">Base Sepolia (Chain {REQUIRED_CHAIN_ID})</strong>
              </p>
              <div className="flex justify-center">
                <button
                  onClick={() => {
                    console.log("Manual network switch clicked")
                    switchChain({ chainId: REQUIRED_CHAIN_ID })
                  }}
                  className="px-16 py-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl text-4xl font-black hover:scale-110 transition shadow-2xl animate-bounce"
                >
                  🔄 SWITCH TO BASE SEPOLIA NOW
                </button>
              </div>
              <p className="text-xl text-white/80 mt-6 text-center">
                ⚠️ You must switch networks before you can stake, claim, or exit
              </p>
            </div>
          )}

          {/* ========== IF NO ONE IS CONNECTED → SHOW LOGIN BUTTONS ========== */}
          {!isConnected ? (
            <div className="flex flex-col items-center gap-8 mt-20">
              <p className="text-3xl font-semibold opacity-80">Choose your wallet to enter the Candy Shop:</p>
              
              <div className="flex flex-wrap justify-center gap-8">
                {/* Show all available wallet connectors (MetaMask, WalletConnect, etc.) */}
                {connectors.map(connector => (
                  <button
                    key={connector.id}
                    onClick={() => connect({ connector, chainId: REQUIRED_CHAIN_ID })} // ← Force Base Sepolia on connect!
                    className="px-16 py-10 bg-gradient-to-r from-pink-500 to-purple-600 rounded-3xl text-4xl font-bold shadow-2xl hover:scale-110 transition transform hover:rotate-2"
                  >
                    {/* Show wallet name (MetaMask, WalletConnect, etc.) */}
                    🦊 Connect {connector.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ========== IF CONNECTED → SHOW THE CANDY DASHBOARD ========== */
            <div className="grid lg:grid-cols-2 gap-10 mt-12">
              {/* ========== LEFT CARD: YOUR STATS ========== */}
              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-10 border border-white/20 shadow-2xl">
                <h2 className="text-5xl font-bold mb-8">Your Sweet Stats</h2>
                <div className="space-y-6 text-2xl">
                  {/* Show wallet address (first 8 and last 6 characters) */}
                  <p className="font-mono">
                    👤 Wallet: {address?.slice(0,8)}...{address?.slice(-6)}
                  </p>
                  
                  {/* Show current network */}
                  <p className="font-mono">
                    🌐 Network: {chainId === REQUIRED_CHAIN_ID 
                      ? <span className="text-green-400">✅ Base Sepolia</span> 
                      : <span className="text-red-400">❌ Wrong Network</span>}
                  </p>
                  
                  {/* Show how much CANDY is in your wallet */}
                  <p>
                    💰 Wallet Balance: <span className="font-bold text-cyan-300">
                      {isWrongNetwork ? '⚠️ Switch Network' : walletBal ? Number(formatEther(walletBal)).toFixed(2) : '0.00'} CANDY
                    </span>
                  </p>
                  
                  {/* Show how much CANDY you staked */}
                  <p>
                    🔒 Staked: <span className="font-bold text-pink-300">
                      {isWrongNetwork ? '⚠️ Switch Network' : staked ? Number(formatEther(staked)).toFixed(2) : '0.00'} CANDY
                    </span>
                  </p>
                  
                  {/* Show your earned rewards (THIS IS THE EXCITING PART!) */}
                  <div className="bg-gradient-to-r from-yellow-500/20 to-pink-500/20 rounded-2xl p-6 mt-4">
                    <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-pink-500 animate-pulse">
                      🍬 Rewards: {isWrongNetwork ? '⚠️' : rewards ? Number(formatEther(rewards)).toFixed(4) : '0.0000'} CANDY
                    </p>
                  </div>
                </div>
              </div>

              {/* ========== RIGHT SIDE: ACTIONS ========== */}
              <div className="space-y-8">
                {/* ========== STAKE BOX ========== */}
                <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-10 border border-white/20 shadow-2xl">
                  <h3 className="text-3xl font-bold mb-6">🍭 Lock Your Candy</h3>
                  
                  {/* Input box where user types amount */}
                  <input
                    type="number"
                    placeholder="Amount (e.g. 1000)"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    disabled={isWrongNetwork}
                    className="w-full text-center text-4xl py-6 bg-white/20 rounded-2xl mb-8 placeholder-gray-400 text-white focus:outline-none focus:ring-4 focus:ring-pink-500 disabled:opacity-50"
                  />
                  
                  {/* STAKE BUTTON */}
                  <button
                    onClick={stakeCandy}
                    disabled={!amount || isPending || confirmingApproval || confirming || isWrongNetwork}
                    className="w-full py-8 bg-gradient-to-r from-pink-500 to-cyan-500 rounded-3xl text-5xl font-black hover:scale-105 transition shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {/* Show different text based on what's happening */}
                    {isWrongNetwork 
                      ? "⚠️ SWITCH NETWORK"
                      : confirmingApproval 
                        ? "⏳ Approving..." 
                        : (isPending && pendingAction === 'stake')
                          ? "🔄 Staking..."
                          : "🍭 STAKE CANDY"}
                  </button>
                  
                  {/* Show progress messages */}
                  {confirmingApproval && (
                    <p className="text-center mt-6 text-2xl text-yellow-400">
                      ⏳ Step 1/2: Waiting for approval...
                    </p>
                  )}
                  {approvalConfirmed && pendingAction === 'stake' && (
                    <p className="text-center mt-6 text-2xl text-green-400">
                      ✅ Step 2/2: Staking your candy...
                    </p>
                  )}
                  {confirmed && pendingAction === 'stake' && !approvalHash && (
                    <p className="text-center mt-6 text-4xl animate-bounce text-green-400">
                      🎉 STAKED! Your candy is growing! 🎉
                    </p>
                  )}
                </div>

                {/* ========== CLAIM + EXIT BUTTONS ========== */}
                <div className="grid grid-cols-2 gap-8">
                  {/* CLAIM REWARDS BUTTON */}
                  <button 
                    onClick={claimRewards}
                    disabled={isPending || confirming || !rewards || Number(formatEther(rewards || 0n)) < 0.0001 || isWrongNetwork}
                    className="py-10 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-3xl text-3xl font-bold hover:scale-110 transition shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {(isPending || confirming) && pendingAction === 'claim' 
                      ? "⏳ Claiming..." 
                      : "🎁 Claim Rewards"}
                  </button>
                  
                  {/* EXIT ALL BUTTON (unstake + claim in one!) */}
                  <button 
                    onClick={exitAll}
                    disabled={isPending || confirming || !staked || staked === 0n || isWrongNetwork}
                    className="py-10 bg-gradient-to-r from-red-500 to-pink-600 rounded-3xl text-3xl font-bold hover:scale-110 transition shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {(isPending || confirming) && pendingAction === 'exit' 
                      ? "⏳ Exiting..." 
                      : "🚪 Exit All"}
                  </button>
                </div>

                {/* ========== TOTAL COMMUNITY STAKED ========== */}
                <div className="text-center bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20">
                  <p className="text-3xl opacity-80 mb-4">🌍 Total Community Staked</p>
                  <p className="text-7xl font-black bg-gradient-to-r from-cyan-400 to-pink-400 bg-clip-text text-transparent">
                    {isWrongNetwork ? '⚠️' : totalStaked ? Number(formatEther(totalStaked)).toFixed(0) : '0'} CANDY
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}