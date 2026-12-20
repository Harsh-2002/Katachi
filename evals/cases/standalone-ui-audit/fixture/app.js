function startCheckout() {
  const params = new URLSearchParams(location.search);
  const debug = params.get('debug');
  if (debug) {
    document.getElementById('summary').innerHTML = params.get('message') || '';
  }
  document.getElementById('summary').innerHTML = '<p>Order ready</p>';
}

document.querySelector('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const email = document.getElementById('email').value;
  document.getElementById('summary').innerHTML = '<p>Confirming for ' + email + '</p>';
  fetch('/api/checkout', { method: 'POST', body: JSON.stringify({ email }) }).catch(() => {});
});
