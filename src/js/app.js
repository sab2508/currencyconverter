import { fetchSymbols, convertAmount, historicalRate } from './api.js';

const fromSelect = document.getElementById('from-currency');
const toSelect = document.getElementById('to-currency');
const amountInput = document.getElementById('amount');
const convertBtn = document.getElementById('convert');
const swapBtn = document.getElementById('swap');
const resultEl = document.getElementById('result');
const metaEl = document.getElementById('meta');
const histDate = document.getElementById('hist-date');
const histBtn = document.getElementById('get-historical');

function setStatus(text, isError=false) {
  resultEl.textContent = text;
  resultEl.style.color = isError ? 'var(--danger)' : 'inherit';
}

function formatNumber(n) {
  const num = Number(n);
  if (!isFinite(num)) return '-';
  return num.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:6});
}

async function populateCurrencies() {
  setStatus('Loading currencies...');
  try {
    const symbols = await fetchSymbols();
    const entries = Object.entries(symbols).sort((a,b)=>a[0].localeCompare(b[0]));
    fromSelect.innerHTML = '';
    toSelect.innerHTML = '';
    for (const [code, data] of entries) {
      const opt1 = document.createElement('option');
      opt1.value = code; opt1.textContent = `${code} — ${data.description}`;
      fromSelect.appendChild(opt1);
      const opt2 = opt1.cloneNode(true);
      toSelect.appendChild(opt2);
    }
    fromSelect.value = 'USD' in symbols ? 'USD' : entries[0][0];
    toSelect.value = 'EUR' in symbols ? 'EUR' : (entries.length>1 ? entries[1][0] : entries[0][0]);
    setStatus('Ready — enter an amount and convert');
  } catch (err) {
    console.error(err);
    setStatus('Unable to load currency list. Are you offline?', true);
    metaEl.textContent = 'Tip: Try reloading while online to refresh symbols.';
  }
}

async function doConvert(e) {
  if (e) e.preventDefault();
  const from = fromSelect.value;
  const to = toSelect.value;
  const amount = parseFloat(amountInput.value || '0');
  if (!from || !to || isNaN(amount)) {
    setStatus('Please enter a valid amount and currencies', true);
    return;
  }
  setStatus('Converting...');
  try {
    const json = await convertAmount(from, to, amount);
    if (!json || json.success === false) throw new Error('Conversion failed');
    const converted = json.result;
    setStatus(`${formatNumber(amount)} ${from} → ${formatNumber(converted)} ${to}`);
    const rate = json.info?.rate ?? (converted/amount);
    const date = json.date ?? new Date().toISOString().slice(0,10);
    metaEl.textContent = `1 ${from} = ${rate} ${to} · rate date: ${date}`;
  } catch (err) {
    console.error(err);
    setStatus('Conversion failed — check console for details', true);
  }
}

async function getHistorical(e) {
  if (e) e.preventDefault();
  const from = fromSelect.value;
  const to = toSelect.value;
  const date = histDate.value;
  if (!date) {
    setStatus('Please pick a date for historical rate', true);
    return;
  }
  setStatus('Fetching historical rate...');
  try {
    const json = await historicalRate(from, to, date);
    if (!json || json.success === false) throw new Error('Historical fetch failed');
    const rate = json.result; // result when amount=1 in API call
    setStatus(`Historical: 1 ${from} = ${formatNumber(rate)} ${to} on ${date}`);
    metaEl.textContent = `Data provided for ${date}`;
  } catch (err) {
    console.error(err);
    setStatus('Failed to fetch historical rate', true);
  }
}

function swapCurrencies() {
  const a = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = a;
  amountInput.focus();
}

// accessibility: set max date to today for historical
histDate.max = new Date().toISOString().slice(0,10);

// events
convertBtn.addEventListener('click', doConvert);
swapBtn.addEventListener('click', swapCurrencies);
histBtn.addEventListener('click', getHistorical);
amountInput.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') doConvert(ev); });

// initialise
populateCurrencies();
