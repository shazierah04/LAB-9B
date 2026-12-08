'use strict';
const $ = id => document.getElementById(id);
const broker = 'wss://broker.emqx.io:8084/mqtt';
let client = null;
let highDemo = false;
function status(text) { $('status').textContent = text; }
function stop() { const old = client; client = null; if (old) old.end(true); }
function display(data, source) {
  const t = data.temperature, v = data.voltage;
  if (!Number.isFinite(t) || !Number.isFinite(v)) return;
  const high = t >= 35;
  const text = `${t} C | ${v.toFixed(1)} V | ${high ? 'HIGH' : 'NORMAL'}`;
  $('reading').textContent = source + ': ' + text;
  $('cube').setAttribute('color', high ? '#dc2626' : '#16a34a');
  $('label').setAttribute('value', text);
}
$('connect').onclick = () => {
  const group = $('group').value.trim();
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(group)) { status('Enter a unique 6-40 character group code (letters, numbers, _ or -).'); return; }
  stop();
  if (typeof mqtt === 'undefined') { status('MQTT library failed to load'); return; }
  const topic = `tec611/lab9b/${group}/sensor`;
  $('reading').textContent = 'Waiting for data';
  status('Connecting...');
  const c = mqtt.connect(broker, {clientId: 'sub_' + Math.random().toString(16).slice(2), connectTimeout: 10000, reconnectPeriod: 0});
  client = c;
  c.on('connect', () => {
    if (client !== c) return;
    status('Connected. Subscribing...');
    c.subscribe(topic, {qos: 1}, (err, granted) => {
      if (client !== c) return;
      if (err || !granted || !granted.length || granted[0].qos >= 128) { status('Subscribe failed: ' + (err ? err.message : 'Broker rejected topic')); return; }
      status('Subscribed: ' + topic);
    });
  });
  c.on('message', (name, msg) => {
    if (client !== c || name !== topic) return;
    try { display(JSON.parse(msg.toString()), 'MQTT'); } catch (e) { status('Invalid data: ' + e.message); }
  });
  c.on('error', e => { if (client === c) status('MQTT error: ' + e.message); });
  c.on('close', () => { if (client === c && !$('status').textContent.startsWith('MQTT error')) status('Disconnected. Click Connect MQTT to retry.'); });
};
$('demo').onclick = () => {
  stop(); highDemo = !highDemo;
  status('LOCAL TEST (no MQTT)');
  display({temperature: highDemo ? 40 : 28, voltage: 5}, 'LOCAL');
};
