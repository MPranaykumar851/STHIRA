let account;
let web3;
let contract;

// Replace with your deployed contract address
const CONTRACT_ADDRESS = "0x1fc6e85941e203d268fb4324d9bb7ca7a6ecd269";

// Replace with your GreenBond ABI from artifacts
const ABI = [
  // paste the ABI array here
];

async function connectWallet() {
  if (window.ethereum) {
    try {
      web3 = new Web3(window.ethereum);
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      account = accounts[0];
      document.getElementById("walletAddress").innerText = "Connected: " + account;

      // Initialize contract
      contract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);
    } catch (error) {
      console.error("User rejected request", error);
    }
  } else {
    alert("MetaMask not detected. Please install it.");
  }
}

async function getBondBalance() {
  if (!contract || !account) {
    alert("Connect wallet first.");
    return;
  }

  try {
    // Assuming it's an ERC-20-style balance function
    const balance = await contract.methods.balanceOf(account).call();
    document.getElementById("bondBalance").innerText = "You hold " + balance + " Green Bonds.";
  } catch (error) {
    console.error("Failed to fetch bond balance", error);
    alert("Could not retrieve bond balance.");
  }
}