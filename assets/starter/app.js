const form = document.querySelector('#sample-form');
const input = document.querySelector('#note');
const list = document.querySelector('#notes');
const status = document.querySelector('#form-status');
const networkStatus = document.querySelector('#network-status');
const notes = [];

function renderNotes() {
  list.replaceChildren();
  if (notes.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Nothing added yet.';
    list.append(empty);
    return;
  }
  for (const note of notes) {
    const item = document.createElement('li');
    item.textContent = note;
    list.append(item);
  }
}

function setNetworkStatus() {
  if (!networkStatus) return;
  networkStatus.textContent = navigator.onLine ? 'Online' : 'Offline · reconnect to continue';
}

if (form && input && list && status) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) {
      status.textContent = 'Enter a note first.';
      input.focus();
      return;
    }
    notes.push(value);
    input.value = '';
    renderNotes();
    status.textContent = `Added note (${notes.length}).`;
    input.focus();
  });
}

window.addEventListener('online', setNetworkStatus);
window.addEventListener('offline', setNetworkStatus);
setNetworkStatus();
