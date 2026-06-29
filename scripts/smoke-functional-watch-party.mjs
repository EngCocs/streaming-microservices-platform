import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';

const baseUrl = (process.argv[2] || 'http://8.232.127.115').replace(/\/$/, '');
const contentId = process.argv[3] || '9da453c6-81f4-421b-aa75-39fe90b14457';
const evidenceDir = 'docs/fase3/evidencias';
const evidenceFile = `${evidenceDir}/smoke-functional-watch-party.txt`;
const password = `Smoke${Date.now()}!a1`;

mkdirSync(evidenceDir, { recursive: true });
writeFileSync(evidenceFile, `Functional smoke Watch Party\nBase URL: ${baseUrl}\nContent ID: ${contentId}\nTimestamp: ${new Date().toISOString()}\n\n`);

function log(line) {
  console.log(line);
  appendFileSync(evidenceFile, `${line}\n`);
}

async function request(method, path, { token, profileId, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (profileId) headers['X-Profile-Id'] = String(profileId);

  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  if (!response.ok) {
    throw new Error(`${method} ${path} HTTP ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function register(label) {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `smoke-${label}-${stamp}@quetxal.test`;
  const response = await request('POST', '/auth/register', {
    body: { name: `Smoke ${label}`, email, password },
  });
  if (!response.accessToken || !response.defaultProfile?.id) {
    throw new Error(`register ${label} did not return access token and default profile`);
  }
  log(`[auth] registered ${label} account=${response.account?.id ?? 'unknown'} profile=${response.defaultProfile.id}`);
  return {
    email,
    token: response.accessToken,
    accountId: response.account?.id,
    profileId: response.defaultProfile.id,
  };
}

async function subscribe(user, planId, label) {
  await request('POST', '/subscriptions', {
    token: user.token,
    body: { planId, currencyCode: 'USD' },
  });
  log(`[subscription] ${label} subscribed planId=${planId}`);
}

function wsUrlFor(token, profileId, profileName) {
  const wsBase = baseUrl.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
  const params = new URLSearchParams({
    token,
    profileId: String(profileId),
    profileName,
  });
  return `${wsBase}/watch-party?${params.toString()}`;
}

function connectWs(user, profileName) {
  const socket = new WebSocket(wsUrlFor(user.token, user.profileId, profileName));
  const pending = [];
  const waiters = [];

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    const waiterIndex = waiters.findIndex((waiter) => waiter.predicate(message));
    if (waiterIndex >= 0) {
      const [waiter] = waiters.splice(waiterIndex, 1);
      clearTimeout(waiter.timer);
      waiter.resolve(message);
      return;
    }
    pending.push(message);
  });

  function waitFor(predicate, label, timeoutMs = 8000) {
    const pendingIndex = pending.findIndex(predicate);
    if (pendingIndex >= 0) {
      const [message] = pending.splice(pendingIndex, 1);
      return Promise.resolve(message);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = waiters.findIndex((waiter) => waiter.resolve === resolve);
        if (index >= 0) waiters.splice(index, 1);
        reject(new Error(`Timed out waiting for ${label}`));
      }, timeoutMs);
      waiters.push({ predicate, resolve, timer });
    });
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out opening WebSocket for ${profileName}`)), 8000);
    socket.addEventListener('open', () => {
      clearTimeout(timer);
      resolve({ socket, waitFor });
    }, { once: true });
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error(`WebSocket error for ${profileName}`));
    }, { once: true });
  });
}

async function main() {
  const premium = await register('premium');
  const standard = await register('standard');
  await subscribe(premium, 3, 'premium');
  await subscribe(standard, 2, 'standard');

  await request('POST', '/playback/progress', {
    token: premium.token,
    profileId: premium.profileId,
    body: {
      profileId: premium.profileId,
      contentId,
      contentType: 'movie',
      minuteStopped: 2,
      secondStopped: 137,
    },
  });
  const resume = await request('GET', `/playback/resume/${contentId}`, {
    token: premium.token,
    profileId: premium.profileId,
  });
  if (Number(resume.secondStopped ?? resume.second_stopped) !== 137) {
    throw new Error(`resume second mismatch: ${JSON.stringify(resume)}`);
  }
  log('[playback] progress saved and resume returned secondStopped=137');

  const resumeFromTokenProfile = await request('GET', `/playback/resume/${contentId}`, {
    token: premium.token,
  });
  if (Number(resumeFromTokenProfile.secondStopped ?? resumeFromTokenProfile.second_stopped) !== 137) {
    throw new Error(`resume token profile mismatch: ${JSON.stringify(resumeFromTokenProfile)}`);
  }
  log('[playback] resume works without explicit X-Profile-Id header');

  const child = await request('POST', '/profiles', {
    token: premium.token,
    body: {
      name: `Kids ${Date.now()}`,
      isChild: true,
      parentalPin: '1234',
      maxAllowedRating: 'PG13',
    },
  });
  if (!child.profile?.isChild) {
    throw new Error(`child profile was not created as child: ${JSON.stringify(child)}`);
  }
  const restrictions = await request('GET', `/profiles/${child.profile.id}/restrictions`, {
    token: premium.token,
  });
  if (!restrictions.isChild || restrictions.maxAllowedRating !== 'PG13') {
    throw new Error(`child restrictions mismatch: ${JSON.stringify(restrictions)}`);
  }
  log(`[profiles] child profile created profile=${child.profile.id} maxAllowedRating=PG13`);

  const creator = await connectWs(premium, 'Premium');
  await creator.waitFor((message) => message.event === 'room:joined' && message.message === 'connected', 'creator connected');
  creator.socket.send(JSON.stringify({ event: 'room:create', contentId }));
  const created = await creator.waitFor((message) => message.event === 'room:created' && message.roomId, 'room created');
  log(`[watch-party] premium created room=${created.roomId}`);

  const guest = await connectWs(standard, 'Standard');
  await guest.waitFor((message) => message.event === 'room:joined' && message.message === 'connected', 'guest connected');
  const invitationUrl = `${baseUrl}/watch/${contentId}?watchPartyRoom=${created.roomId}`;
  guest.socket.send(JSON.stringify({ event: 'room:join', roomId: invitationUrl }));
  await guest.waitFor((message) => message.event === 'room:joined' && message.roomId === created.roomId, 'guest joined room');
  log('[watch-party] standard joined premium room using invitation URL');

  guest.socket.send(JSON.stringify({ event: 'room:chat', roomId: created.roomId, message: 'smoke chat' }));
  await creator.waitFor((message) => message.event === 'room:chat' && message.message === 'smoke chat', 'chat broadcast');
  log('[watch-party] chat broadcast received');

  creator.socket.send(JSON.stringify({ event: 'playback:seek', roomId: created.roomId, positionSeconds: 42, timestamp: Date.now() }));
  await guest.waitFor((message) => message.event === 'playback:seek' && Number(message.positionSeconds) === 42, 'playback sync');
  log('[watch-party] playback sync event received by standard user');

  creator.socket.close();
  guest.socket.close();
  log('\nRESULT=PASS');
}

main().catch((error) => {
  log(`\nRESULT=FAIL ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
