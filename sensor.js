'use strict';
const $ = id => document.getElementById(id);
const broker = 'wss://broker.emqx.io:8084/mqtt';
let client = null;
let activeTopic = '';
function status(text) { $('status').textContent = text; }
function stop() {
  const old = client; client = null;
  if (old) old.end(true);
  $('send').disabled = true;
}
$('temp').oninput = () => $('tOut').textContent = $('temp').value;
$('volt').oninput = () => $('vOut').textContent = Number($('volt').value).toFixed(1);
$('connect').onclick = () => {
  const group = $('group').value.trim();
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(group)) {
    status('Enter a unique 6-40 character group code (letters, numbers, _ or -).'); return;
  }
  stop();
  if (typeof mqtt === 'undefined') { status('MQTT library failed to load'); return; }
  activeTopic = `tec611/lab9b/${group}/sensor`;
  status('Connecting...');
  const c = mqtt.connect(broker, {clientId: 'pub_' + Math.random().toString(16).slice(2), connectTimeout: 10000, reconnectPeriod: 0});
  client = c;
  c.on('connect', () => { if (client !== c) return; $('send').disabled = false; status('Connected: ' + activeTopic); });
  c.on('error', e => { if (client === c) { $('send').disabled = true; status('MQTT error: ' + e.message); } });
  c.on('close', () => { if (client === c) { $('send').disabled = true; if (!$('status').textContent.startsWith('MQTT error')) status('Disconnected. Click Connect MQTT to retry.'); } });
};
$('send').onclick = () => {
  const c = client;
  if (!c || !c.connected) { status('Not connected'); return; }
  const payload = JSON.stringify({temperature: Number($('temp').value), voltage: Number($('volt').value)});
  c.publish(activeTopic, payload, {qos: 1, retain: false}, err => {
    if (client !== c) return;
    status(err ? 'Publish error: ' + err.message : 'Published: ' + activeTopic);
    $('payload').textContent = payload;
  });
};
