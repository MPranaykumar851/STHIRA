let userBonds = [];

async function loadUserBonds() {
    if (!contract || !userAccount) {
        document.getElementById('bondsList').innerHTML = '<p>Please connect your wallet to view your bonds.</p>';
        return;
    }

    try {
        const totalBonds = await contract.methods.totalBonds().call();
        const bondPromises = [];

        for (let i = 1; i <= totalBonds; i++) {
            bondPromises.push(contract.methods.getBond(i).call());
        }

        const bonds = await Promise.all(bondPromises);
        userBonds = bonds.filter(bond => bond.investor.toLowerCase() === userAccount.toLowerCase());

        displayBonds(userBonds);
    } catch (error) {
        console.error('Error loading bonds:', error);
        document.getElementById('bondsList').innerHTML = '<p class="error">Error loading bonds. Please try again.</p>';
    }
}

function displayBonds(bonds) {
    const bondsListElement = document.getElementById('bondsList');
    if (bonds.length === 0) {
        bondsListElement.innerHTML = '<p>No bonds found for this wallet.</p>';
        return;
    }

    const bondsList = bonds.map(bond => `
        <div class="bond-card">
            <h4>Bond #${bond.id}</h4>
            <div class="bond-details">
                <p><strong>Project:</strong> ${bond.projectType}</p>
                <p><strong>Amount:</strong> ${Web3.utils.fromWei(bond.amount, 'ether')} ETH</p>
                <p><strong>Purchase Date:</strong> ${new Date(bond.timestamp * 1000).toLocaleDateString()}</p>
                <a href="https://etherscan.io/address/${bond.investor}" target="_blank" class="verify-link">
                    <i class="fas fa-external-link-alt"></i> View on Etherscan
                </a>
            </div>
        </div>
    `).join('');

    bondsListElement.innerHTML = bondsList;
}

async function verifyBond() {
    const bondId = document.getElementById('bondId').value;
    if (!bondId) {
        alert('Please enter a bond ID');
        return;
    }

    try {
        const bond = await contract.methods.getBond(bondId).call();
        const resultElement = document.getElementById('verificationResult');
        
        resultElement.innerHTML = `
            <div class="verification-card">
                <h4>Bond Verification Result</h4>
                <div class="verification-details">
                    <p><strong>Bond ID:</strong> ${bond.id}</p>
                    <p><strong>Project Type:</strong> ${bond.projectType}</p>
                    <p><strong>Amount:</strong> ${Web3.utils.fromWei(bond.amount, 'ether')} ETH</p>
                    <p><strong>Owner:</strong> ${bond.investor}</p>
                    <p><strong>Issue Date:</strong> ${new Date(bond.timestamp * 1000).toLocaleDateString()}</p>
                    <a href="https://etherscan.io/tx/${bond.transactionHash}" target="_blank" class="verify-link">
                        <i class="fas fa-external-link-alt"></i> Verify on Blockchain
                    </a>
                </div>
            </div>
        `;
    } catch (error) {
        document.getElementById('verificationResult').innerHTML = `
            <p class="error">Error: Bond not found or invalid ID</p>
        `;
    }
}

async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            // Request account access
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            userAccount = accounts[0];
            
            // Show success message
            const walletStatus = document.getElementById('walletStatus');
            walletStatus.innerHTML = `
                <div class="success-message">
                    <i class="fas fa-check-circle"></i>
                    Wallet Connected: ${userAccount.slice(0, 6)}...${userAccount.slice(-4)}
                </div>
            `;
            
            // Show contract address
            document.getElementById('contractAddress').style.display = 'block';
            
            // Load user's bonds
            loadUserBonds();
            
        } catch (error) {
            console.error(error);
            document.getElementById('walletStatus').innerHTML = `
                <div class="error-message">
                    Failed to connect wallet: ${error.message}
                </div>
            `;
        }
    } else {
        document.getElementById('walletStatus').innerHTML = `
            <div class="error-message">
                Please install MetaMask to use this feature
            </div>
        `;
    }
}

// Load bonds when wallet connects
document.addEventListener('DOMContentLoaded', () => {
    if (typeof ethereum !== 'undefined') {
        ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length > 0) {
                userAccount = accounts[0];
                document.getElementById('walletAddress').innerText = 'Connected: ' + userAccount;
                loadUserBonds();
            } else {
                document.getElementById('walletAddress').innerText = 'Wallet not connected';
                document.getElementById('bondsList').innerHTML = '<p>Please connect your wallet to view your bonds.</p>';
            }
        });
    }
});