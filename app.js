// app.js - Web3 interactions + local mocks
// Placeholders - you must deploy the contract and paste address+ABI here
const CONTRACT_ADDRESS = ""; // paste contract address
const CONTRACT_ABI = []; // paste contract ABI array

let provider, signer, contract;

async function connectWallet(){
  if(!window.ethereum) return alert('Install MetaMask');
  provider = new ethers.BrowserProvider(window.ethereum);
  await window.ethereum.request({ method: 'eth_requestAccounts' });
  signer = await provider.getSigner();
  document.getElementById('walletDisplay').innerText = 'Connected: ' + await signer.getAddress();
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length) contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  loadMocks();
}

function loadMocks(){
  // Mock balances from localStorage
  const b = localStorage.getItem('contract_balance_' + getUserKey()) || '0';
  document.getElementById('balance').innerText = b;
  const inv = localStorage.getItem('invested_' + getUserKey()) || '0';
  document.getElementById('invested').innerText = inv;
  renderListings();
}

function getUserKey(){
  const l = localStorage.getItem('loggedIn') || '';
  return l.startsWith('wallet:') ? l : ('email:' + l);
}

// Deposit: send ETH to contract address (if configured) or mock store
async function deposit(){
  const amt = document.getElementById('depositAmount').value;
  if(!amt) return alert('Enter amount');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length){
    // send native transaction to contract
    await signer.sendTransaction({ to: CONTRACT_ADDRESS, value: ethers.parseEther(amt) });
    alert('TX sent to contract (check explorer)');
  } else {
    // mock: store in localStorage balance
    const key = 'contract_balance_' + getUserKey();
    const cur = Number(localStorage.getItem(key) || '0');
    localStorage.setItem(key, (cur + Number(amt)).toString());
    alert('Deposit (mock) saved locally');
    loadMocks();
  }
}

async function withdraw(){
  const amt = document.getElementById('withdrawAmount').value;
  if(!amt) return alert('Enter amount');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length && contract){
    await contract.withdraw(ethers.parseEther(amt));
    alert('Withdraw transaction sent');
  } else {
    const key = 'contract_balance_' + getUserKey();
    const cur = Number(localStorage.getItem(key) || '0');
    if(cur < Number(amt)) return alert('Insufficient balance (mock)');
    localStorage.setItem(key, (cur - Number(amt)).toString());
    alert('Withdraw (mock) processed locally');
    loadMocks();
  }
}

async function invest(){
  const amt = document.getElementById('investAmount').value;
  if(!amt) return alert('Enter amount');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length && contract){
    await contract.invest(ethers.parseEther(amt));
    alert('Invest tx sent');
  } else {
    const keyBal = 'contract_balance_' + getUserKey();
    const cur = Number(localStorage.getItem(keyBal) || '0');
    if(cur < Number(amt)) return alert('Not enough balance (mock)');
    localStorage.setItem(keyBal, (cur - Number(amt)).toString());
    const keyInv = 'invested_' + getUserKey();
    const curInv = Number(localStorage.getItem(keyInv) || '0');
    localStorage.setItem(keyInv, (curInv + Number(amt)).toString());
    alert('Invested (mock)');
    loadMocks();
  }
}

// Escrow functions (mock if no contract)
async function createEscrow(){
  const seller = document.getElementById('seller').value;
  const amount = document.getElementById('escrowAmount').value;
  if(!seller || !amount) return alert('Provide seller and amount');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length && contract){
    const tx = await contract.createEscrow(seller, ethers.parseEther(amount));
    await tx.wait();
    alert('Escrow created on-chain');
  } else {
    // local escrow store
    const list = JSON.parse(localStorage.getItem('local_escrows') || '[]');
    const id = list.length;
    list.push({ id, buyer: getUserKey(), seller, amountETH: amount, funded:false, released:false });
    localStorage.setItem('local_escrows', JSON.stringify(list));
    alert('Escrow created (mock) id:' + id);
    renderListings();
  }
}

async function fundEscrow(){
  const id = Number(document.getElementById('fundId').value);
  if(isNaN(id)) return alert('Provide escrow id');
  const list = JSON.parse(localStorage.getItem('local_escrows') || '[]');
  const esc = list[id];
  if(!esc) return alert('Escrow not found');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length && contract){
    // call fundEscrow with value
    await contract.fundEscrow(id, { value: ethers.parseEther(esc.amountETH) });
    alert('Fund tx sent');
  } else {
    esc.funded = true;
    list[id] = esc;
    localStorage.setItem('local_escrows', JSON.stringify(list));
    alert('Escrow funded (mock)');
    renderListings();
  }
}

async function releaseEscrow(){
  const id = Number(document.getElementById('releaseId').value);
  if(isNaN(id)) return alert('Provide escrow id');
  const list = JSON.parse(localStorage.getItem('local_escrows') || '[]');
  const esc = list[id];
  if(!esc) return alert('Escrow not found');
  if(CONTRACT_ADDRESS && CONTRACT_ABI.length && contract){
    await contract.releaseEscrow(id);
    alert('Release tx sent');
  } else {
    esc.released = true;
    list[id] = esc;
    localStorage.setItem('local_escrows', JSON.stringify(list));
    alert('Escrow released (mock)');
    renderListings();
  }
}

async function refundEscrow(){
  const id = Number(document.getElementById('refundId').value);
  if(isNaN(id)) return alert('Provide escrow id');
  const list = JSON.parse(localStorage.getItem('local_escrows') || '[]');
  const esc = list[id];
  if(!esc) return alert('Escrow not found');
  esc.released = true;
  list[id] = esc;
  localStorage.setItem('local_escrows', JSON.stringify(list));
  alert('Escrow refunded (mock)');
  renderListings();
}

// local listings
function createLocalListing(){
  const seller = prompt('seller address (or leave blank for you)');
  const amount = prompt('amount in ETH');
  const listings = JSON.parse(localStorage.getItem('local_listings') || '[]');
  listings.push({ seller: seller || getUserKey(), amountETH: amount, status:'open' });
  localStorage.setItem('local_listings', JSON.stringify(listings));
  renderListings();
}

function renderListings(){
  const ul = document.getElementById('listings');
  ul.innerHTML = '';
  const listings = JSON.parse(localStorage.getItem('local_listings') || '[]');
  listings.forEach((l, i) => {
    const li = document.createElement('li');
    li.innerText = `#${i} seller:${l.seller} amount:${l.amountETH} status:${l.status}`;
    const btn = document.createElement('button');
    btn.innerText = 'Buy (mock)';
    btn.style.marginLeft='8px';
    btn.onclick = () => { alert('In production: this would create+fund an escrow on-chain'); };
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

// show mocks on load
if(location.pathname.endsWith('dashboard.html')){
  document.addEventListener('DOMContentLoaded', loadMocks);
}
