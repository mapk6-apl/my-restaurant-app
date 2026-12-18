export function googlePage(clientId: string) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Sign in to Sombr</title>
  <style>
    body { background:#fffcf6; color:#38261d; font:16px/1.5 system-ui; margin:0; }
    main { margin:12vh auto; padding:24px; max-width:360px; }
    h1 { font:italic 42px Georgia; }
    output { display:block; font:bold 32px monospace; letter-spacing:4px; }
  </style>
</head>
<body>
  <main>
    <h1>sombr</h1>
    <h2>Sign in to your account</h2>
    <p id="message" role="status">Choose your Google account to get a code for the Sombr app.</p>
    <output></output>
    <div id="g_id_onload" data-client_id="${clientId}" data-callback="signIn" data-auto_prompt="false"></div>
    <div class="g_id_signin" data-type="standard" data-size="large" data-shape="pill"></div>
    <p>Only enter your code in Sombr. Never share it with anyone.</p>
  </main>
  <script>
    async function signIn(result) {
      const message = document.getElementById('message');
      message.textContent = 'Verifying your account…';
      try {
        const response = await fetch('/api/auth/google/browser', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: result.credential })
        });
        const data = await response.json();
        if (!response.ok) throw new Error();
        document.querySelector('.g_id_signin').hidden = true;
        message.textContent = 'Return to Sombr and enter this code within 5 minutes.';
        document.querySelector('output').textContent = data.code;
      } catch {
        message.textContent = 'Could not verify your account. Try signing in again.';
      }
    }
  </script>
  <script src="https://accounts.google.com/gsi/client" async></script>
</body>
</html>`;
}
