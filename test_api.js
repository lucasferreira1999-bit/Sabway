// test_api.js
async function run() {
  const uniqueEmail = `jogador_${Date.now()}@netsubwaybr.com`;
  const registerPayload = {
    name: 'Ana Carolina',
    email: uniqueEmail,
    cpf: `${Math.floor(100+Math.random()*900)}.${Math.floor(100+Math.random()*900)}.${Math.floor(100+Math.random()*900)}-99`,
    phone: '(11) 97777-8888',
    password: 'minhaSenhaForte2026'
  };

  console.log('--- 1. Testing Registration of New User ---');
  let regRes = await fetch('http://localhost:8080/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registerPayload)
  });
  let regData = await regRes.json();
  console.log('Register status:', regRes.status, regData);

  const token = regData.token;

  console.log('\n--- 2. Testing Get User Profile (/api/auth/me) ---');
  let meRes = await fetch('http://localhost:8080/api/auth/me', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  let meData = await meRes.json();
  console.log('Me status:', meRes.status, meData);

  console.log('\n--- 3. Testing Deposit (/api/wallet/deposit) ---');
  let depRes = await fetch('http://localhost:8080/api/wallet/deposit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ amount: 100.00 })
  });
  let depData = await depRes.json();
  console.log('Deposit status:', depRes.status, depData);

  console.log('\n--- 4. Testing Match Bet (/api/games/subway/bet) ---');
  let betRes = await fetch('http://localhost:8080/api/games/subway/bet', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ amount: 30.00 })
  });
  let betData = await betRes.json();
  console.log('Bet status:', betRes.status, betData);

  console.log('\n--- 5. Testing Match Win (/api/games/subway/win) ---');
  let winRes = await fetch('http://localhost:8080/api/games/subway/win', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ amount: 45.00 })
  });
  let winData = await winRes.json();
  console.log('Win status:', winRes.status, winData);

  console.log('\n--- 6. Testing Withdrawal (/api/wallet/withdraw) ---');
  let withRes = await fetch('http://localhost:8080/api/wallet/withdraw', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      amount: 50.00,
      pix_key: '11977778888',
      key_type: 'Celular'
    })
  });
  let withData = await withRes.json();
  console.log('Withdraw status:', withRes.status, withData);

  console.log('\n--- 7. Testing User Transactions (/api/wallet/transactions) ---');
  let txRes = await fetch('http://localhost:8080/api/wallet/transactions', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  let txData = await txRes.json();
  console.log('Transactions count:', txData.transactions?.length);
  console.log(txData.transactions);

  console.log('\n--- 8. Testing Admin Stats & Users List ---');
  let statRes = await fetch('http://localhost:8080/api/admin/stats');
  let statData = await statRes.json();
  console.log('Stats:', statData);

  let usersRes = await fetch('http://localhost:8080/api/admin/users');
  let usersData = await usersRes.json();
  console.log('Total registered users in SQLite:', usersData.count);
  console.log('Users list:', usersData.users.map(u => ({ id: u.id, name: u.name, email: u.email, balance: u.balance })));
}

run().catch(console.error);
