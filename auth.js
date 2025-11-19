// auth.js - supports LocalStorage auth and Wallet login
async function hash(text) {
  const msgUint8 = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  return Array.from(new Uint8Array(hashBuffer)).map(b=>b.toString(16).padStart(2,'0')).join('');
}

function showTab(id){
  document.querySelectorAll('.tab').forEach(t=>t.style.display='none');
  document.getElementById(id).style.display='block';
}

// Local signup/login
async function signup(){
  const email = document.getElementById('signupEmail').value.trim();
  const pass = document.getElementById('signupPassword').value;
  if(!email || pass.length<6) return alert('Provide valid email and pass >=6 chars');
  let users = JSON.parse(localStorage.getItem('users') || '{}');
  if(users[email]) return alert('User exists');
  users[email] = await hash(pass);
  localStorage.setItem('users', JSON.stringify(users));
  alert('Signup ok — please login');
  showTab('login');
}

async function login(){
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPassword').value;
  let users = JSON.parse(localStorage.getItem('users') || '{}');
  if(!users[email]) return alert('No user');
  const h = await hash(pass);
  if(h !== users[email]) return alert('Wrong pass');
  localStorage.setItem('loggedIn', email);
  location.href='dashboard.html';
}

function logout(){
  localStorage.removeItem('loggedIn');
  location.href='index.html';
}

// Wallet login
async function walletLogin(){
  if(!window.ethereum) return alert('Install MetaMask');
  try{
    const provider = new ethers.BrowserProvider(window.ethereum);
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    const signer = await provider.getSigner();
    const addr = await signer.getAddress();
    // store wallet login identifier
    localStorage.setItem('loggedInWallet', addr);
    document.getElementById('walletAddr').innerText = 'Connected: ' + addr;
    // redirect to dashboard and indicate wallet
    localStorage.setItem('loggedIn', 'wallet:' + addr);
    setTimeout(()=>location.href='dashboard.html', 700);
  }catch(e){ alert('Wallet connect canceled'); }
}

// protect dashboard on load
if(location.pathname.endsWith('dashboard.html')){
  if(!localStorage.getItem('loggedIn')) location.href='index.html';
  else {
    const who = localStorage.getItem('loggedIn');
    document.addEventListener('DOMContentLoaded', ()=> {
      const badge = document.getElementById('userBadge');
      badge.innerText = who.startsWith('wallet:') ? ('Wallet ' + who.slice(7,15) + '...') : who;
    });
  }
}
