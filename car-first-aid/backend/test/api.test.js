import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import request from 'supertest';
import { SMTPServer } from 'smtp-server';

process.env.NODE_ENV = 'test';
delete process.env.MONGODB_URI;
for (const name of ['AI_BASE_URL', 'SMTP_USER', 'SMTP_PASS', 'VERCEL']) delete process.env[name];

const { default: app } = await import('../app.js');
const db = await import('../config/db.js');
const { getAppUrl } = await import('../config/appUrl.js');
const { parseDiagnosis } = await import('../services/aiService.js');

const problem = {
  symptom: 'BRAKE PROBLEMS',
  details: 'The pedal feels spongy and it is getting worse',
  carDetails: { make: 'Honda', model: 'Civic', year: '2018' }
};

describe('without a database or AI provider', () => {
  it('reports what is configured', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.services.database, 'not configured');
  });

  it('diagnoses from the built-in knowledge base', async () => {
    const { body } = await request(app).post('/api/ai-diagnose').send(problem).expect(200);
    assert.equal(body.data.severity, 'high');
    assert.equal(body.data.isAiGenerated, false);
    assert.equal(body.data.saved, false);
    assert.ok(body.data.causes.includes('Air in brake lines'));
  });

  it('diagnoses as a guest when the session cannot be checked', async () => {
    await request(app).post('/api/ai-diagnose').set('Cookie', 'cfa_session=x').send(problem).expect(200);
  });

  it('uses the check-engine guidance for warning lights', async () => {
    const { body } = await request(app)
      .post('/api/ai-diagnose').send({ ...problem, symptom: 'WARNING LIGHTS' }).expect(200);
    assert.equal(body.data.symptom, 'WARNING LIGHTS');
    assert.ok(body.data.causes.includes('Oxygen sensor malfunction'));
  });

  it('rejects invalid input', async () => {
    await request(app).post('/api/ai-diagnose').send({}).expect(400);
    const carDetails = { ...problem.carDetails, year: '1492' };
    await request(app).post('/api/ai-diagnose').send({ ...problem, carDetails }).expect(400);
    await request(app).post('/api/ai-diagnose').type('json').send('{nope').expect(400);
  });

  it('answers 503 on database routes and 404 on unknown ones', async () => {
    await request(app).get('/api/parts').expect(503);
    await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'secret1' }).expect(503);
    const { body } = await request(app).get('/api/auth/session').expect(200);
    assert.equal(body.data, null);
    const out = await request(app).post('/api/auth/logout').set('Cookie', 'cfa_session=x').expect(503);
    assert.match(out.headers['set-cookie'][0], /cfa_session=;/);
    await request(app).get('/api/nope').expect(404);
  });
});

describe('AI provider', () => {
  let server;
  let reply;
  let received;

  before(async () => {
    server = http.createServer((req, res) => {
      received = { url: req.url, authorization: req.headers.authorization };
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ choices: [{ message: { content: reply } }] }));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    process.env.AI_BASE_URL = `http://127.0.0.1:${server.address().port}/v1/`;
    process.env.AI_MODEL = 'test-model';
    process.env.AI_API_KEY = 'test-key';
  });

  after(() => {
    server.close();
    delete process.env.AI_BASE_URL;
  });

  it('returns the AI diagnosis', async () => {
    reply = '```json\n{"causes":["Air in lines"],"severity":"High","solutions":"Bleed the brakes"}\n```';
    const { body } = await request(app).post('/api/ai-diagnose').send(problem).expect(200);
    assert.equal(body.data.isAiGenerated, true);
    assert.equal(body.data.severity, 'high');
    assert.deepEqual(body.data.solutions, ['Bleed the brakes']);
    assert.deepEqual(received, { url: '/v1/chat/completions', authorization: 'Bearer test-key' });
  });

  it('falls back when the reply is unusable', async () => {
    reply = 'Sorry, I cannot help with that.';
    const { body } = await request(app).post('/api/ai-diagnose').send(problem).expect(200);
    assert.equal(body.data.isAiGenerated, false);
  });

  it('rejects replies with missing fields', () => {
    assert.throws(() => parseDiagnosis('{"severity":"high"}'));
  });
});

// Needs a disposable MongoDB; its "car-first-aid-test" database is dropped.
const testUri = process.env.TEST_MONGODB_URI;

describe('with a database', { skip: testUri ? false : 'TEST_MONGODB_URI is not set' }, () => {
  const user = { name: 'Test', email: 'Some.One+car@Example.com', password: 'correct horse', ageConfirmed: true };
  const credentials = { email: 'some.one+car@example.com', password: user.password };
  const browser = () => request.agent(app);
  const login = async (body = credentials) => {
    const agent = browser();
    await agent.post('/api/auth/login').send(body).expect(200);
    return agent;
  };
  const whoAmI = async (agent) => (await agent.get('/api/auth/session').expect(200)).body.data;
  const register = async (name) => {
    const agent = browser();
    const body = { name, email: `${name}@example.com`, password: 'correct horse', ageConfirmed: true };
    await agent.post('/api/auth/register').send(body).expect(201);
    return { agent, body };
  };

  before(async () => {
    const uri = new URL(testUri);
    uri.pathname = '/car-first-aid-test';
    process.env.MONGODB_URI = uri.toString();
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('reports a working connection', async () => {
    const { body } = await request(app).get('/api/health').expect(200);
    assert.equal(body.services.database, 'connected');
  });

  it('registers without letting the caller choose a role', async () => {
    const agent = browser();
    const { body } = await agent.post('/api/auth/register').send({ ...user, role: 'admin' }).expect(201);
    assert.equal(body.data.role, 'user');
    assert.equal(body.data.password, undefined);
    assert.equal((await whoAmI(agent)).email, credentials.email);
    await agent.post('/api/auth/register').send(user).expect(409);
    await agent.post('/api/auth/register').send({ ...user, email: 'n@example.com', password: 'short' }).expect(400);
    await agent.post('/api/auth/register').send({ ...user, email: 'm@example.com', ageConfirmed: false }).expect(400);
  });

  it('creates one account when the same email signs up twice at once', async () => {
    const body = { name: 'Twin', email: 'twin@example.com', password: 'correct horse', ageConfirmed: true };
    const results = await Promise.all([1, 2, 3].map(() => request(app).post('/api/auth/register').send(body)));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  });

  it('keeps the session in a protected cookie and only its hash in the database', async () => {
    const res = await request(app).post('/api/auth/login')
      .set('X-Forwarded-Proto', 'https').send(credentials).expect(200);
    const cookie = res.headers['set-cookie'][0];
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(cookie.includes(flag), flag);
    const token = cookie.match(/cfa_session=([^;]+)/)[1];
    assert.ok(!JSON.stringify(res.body).includes(token));
    const sessions = await mongoose.model('Session').find().lean();
    assert.ok(sessions.length > 0 && !JSON.stringify(sessions).includes(token));
  });

  it('rejects bad credentials the same way for known and unknown emails', async () => {
    const attempt = (body) => request(app).post('/api/auth/login').send(body);
    const wrong = await attempt({ ...credentials, password: 'wrong' }).expect(401);
    const unknown = await attempt({ email: 'nobody@example.com', password: 'wrong' }).expect(401);
    assert.deepEqual(wrong.body, unknown.body);
    await attempt({ ...credentials, password: { $ne: null } }).expect(400);
    await attempt({ email: { $ne: null }, password: 'x' }).expect(400);
  });

  it('blocks repeated guesses, also when they arrive together', async () => {
    const { body } = await register('guessed');
    // Own addresses, to stay clear of the limit on logins per address
    const guess = (password) => request(app).post('/api/auth/login').set('X-Forwarded-For', '10.0.0.1').send({ email: body.email, password });
    const results = await Promise.all(Array.from({ length: 12 }, () => guess('wrong')));
    assert.equal(results.filter((r) => r.status === 401).length, 10);
    assert.equal(results.filter((r) => r.status === 429).length, 2);
    await guess(body.password).expect(429);
    await login();

    await mongoose.model('LoginAttempt').updateMany({}, { expiresAt: new Date(0) });
    await guess(body.password).expect(200);
  });

  it('ends the session on logout and on expiry', async () => {
    const agent = await login();
    const cookie = (await request(app).post('/api/auth/login').send(credentials)).headers['set-cookie'][0].split(';')[0];
    const history = () => request(app).get('/api/diagnosis/history').set('Cookie', cookie);
    await history().expect(200);
    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(200);
    await history().expect(401);

    assert.ok(await whoAmI(agent));
    await mongoose.model('Session').updateMany({}, { expiresAt: new Date(0) });
    assert.equal(await whoAmI(agent), null);
    await agent.get('/api/diagnosis/history').expect(401);
  });

  it('changes the password and logs out other browsers', async () => {
    const { agent, body } = await register('changer');
    const other = await login({ email: body.email, password: body.password });
    const change = (currentPassword, newPassword) =>
      agent.put('/api/auth/password').send({ currentPassword, newPassword });
    await change('wrong', 'new password').expect(400);
    await change(body.password, 'short').expect(400);
    await change(body.password, 'new password').expect(200);
    assert.ok(await whoAmI(agent));
    assert.equal(await whoAmI(other), null);
    await request(app).post('/api/auth/login').send({ email: body.email, password: body.password }).expect(401);

    const third = await login({ email: body.email, password: 'new password' });
    const { body: result } = await agent.post('/api/auth/logout-others').expect(200);
    assert.equal(result.data.count, 1);
    assert.equal(await whoAmI(third), null);
    await request(app).post('/api/auth/logout-others').expect(401);
  });

  it('deletes the account with its history and nobody else\'s', async () => {
    const { agent, body } = await register('leaver');
    const stays = await login();
    for (const a of [agent, stays]) await a.post('/api/ai-diagnose').send(problem).expect(200);
    const count = () => mongoose.model('Diagnosis').countDocuments();
    assert.equal(await count(), 2);
    await agent.delete('/api/auth/account').send({ password: 'wrong' }).expect(400);
    await agent.delete('/api/auth/account').send({ password: body.password }).expect(200);
    assert.equal(await count(), 1);
    assert.equal(await whoAmI(agent), null);
    await request(app).post('/api/auth/login').send({ email: body.email, password: body.password }).expect(401);
    await mongoose.model('Diagnosis').deleteMany();
  });

  describe('forgotten passwords', () => {
    const inbox = [];
    let smtp;
    const forgot = (email) => request(app).post('/api/auth/forgot-password').send({ email });
    const reset = (token, password) => request(app).post('/api/auth/reset-password').send({ token, password });
    const until = async (check) => {
      for (let i = 0; i < 100 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 50));
      assert.ok(check(), 'timed out');
    };
    const settle = () => new Promise((resolve) => setTimeout(resolve, 400));
    const tokenFrom = (mail) => mail.body.match(/reset-password#([\w-]+)/)[1];
    const requestToken = async (email) => {
      const before = inbox.length;
      await forgot(email).expect(200);
      await until(() => inbox.length > before);
      return tokenFrom(inbox.at(-1));
    };

    before(async () => {
      smtp = new SMTPServer({
        hideSTARTTLS: true,
        allowInsecureAuth: true,
        logger: false,
        onAuth: ({ username, password }, session, done) =>
          username === 'site@example.com' && password === 'abcdefgh'
            ? done(null, { user: username })
            : done(new Error('Invalid login')),
        onData: (stream, session, done) => {
          let raw = '';
          stream.on('data', (chunk) => (raw += chunk));
          stream.on('end', () => {
            // Undo quoted-printable
            const body = raw.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
            inbox.push({ to: session.envelope.rcptTo[0].address, body });
            done();
          });
        }
      });
      await new Promise((resolve) => smtp.listen(0, '127.0.0.1', resolve));
    });

    after(async () => {
      for (const name of ['SMTP_USER', 'SMTP_PASS', 'SMTP_HOST', 'SMTP_PORT', 'APP_URL']) delete process.env[name];
      await new Promise((resolve) => smtp.close(resolve));
    });

    it('says so when email is not set up', async () => {
      await forgot('a@example.com').expect(503);
      Object.assign(process.env, {
        SMTP_HOST: '127.0.0.1',
        SMTP_PORT: String(smtp.server.address().port),
        SMTP_USER: 'site@example.com',
        SMTP_PASS: 'abcd efgh',
        APP_URL: 'https://site.example/'
      });
      const { body } = await request(app).get('/api/health').expect(200);
      assert.equal(body.services.email, 'connected');
    });

    it('resets the password once, logs out everywhere and lifts a lockout', async () => {
      const { agent, body: { email, password } } = await register('forgetful');
      const address = '10.0.0.2';
      const signIn = (p) => request(app).post('/api/auth/login').set('X-Forwarded-For', address).send({ email, password: p });
      for (let i = 0; i < 10; i++) await signIn('wrong');
      await signIn(password).expect(429);

      const res = await request(app).post('/api/auth/forgot-password')
        .set('Host', 'evil.example').set('X-Forwarded-Host', 'evil.example').send({ email }).expect(200);
      await until(() => inbox.length === 1);
      const [mail] = inbox;
      assert.equal(mail.to, email);
      assert.ok(mail.body.includes('https://site.example/reset-password#') && !mail.body.includes('evil.example'));
      const token = tokenFrom(mail);
      assert.ok(!JSON.stringify(res.body).includes(token));
      assert.ok(!JSON.stringify(await mongoose.model('PasswordReset').find().lean()).includes(token));

      await reset(token, 'short').expect(400);
      const results = await Promise.all([1, 2].map(() => reset(token, 'brand new pass').set('X-Forwarded-For', address)));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
      assert.equal(await whoAmI(agent), null);
      await signIn(password).expect(401);
      await signIn('brand new pass').expect(200);
      await until(() => inbox.length === 2);
      assert.match(inbox[1].body, /was just changed/);
    });

    it('answers the same for unknown emails and sends them nothing', async () => {
      const { body } = await register('known');
      const before = inbox.length;
      const known = await forgot(body.email).expect(200);
      const unknown = await forgot('nobody@example.com').expect(200);
      assert.deepEqual(known.body, unknown.body);
      await until(() => inbox.length > before);
      await settle();
      assert.deepEqual(inbox.slice(before).map((m) => m.to), [body.email]);
      await forgot({ $ne: null }).expect(400);
    });

    it('sends at most three links an hour', async () => {
      const { body } = await register('flooded');
      const before = inbox.length;
      for (let i = 0; i < 5; i++) await forgot(body.email).expect(200);
      await until(() => inbox.length === before + 3);
      await settle();
      assert.equal(inbox.length, before + 3);
    });

    it('rejects expired links, and links from before a password change', async () => {
      const { agent, body } = await register('late');
      const expired = await requestToken(body.email);
      await mongoose.model('PasswordReset').updateMany({}, { expiresAt: new Date(0) });
      await reset(expired, 'brand new pass').expect(400);

      const old = await requestToken(body.email);
      await agent.put('/api/auth/password')
        .send({ currentPassword: body.password, newPassword: 'changed myself' }).expect(200);
      await reset(old, 'brand new pass').expect(400);
      await reset({ $ne: null }, 'brand new pass').expect(400);
      assert.ok(await whoAmI(agent));
    });
  });

  it('saves diagnoses to the history of the logged-in user only', async () => {
    const agent = await login();
    const { body } = await agent.post('/api/ai-diagnose').send(problem).expect(200);
    assert.equal(body.data.saved, true);

    const history = await agent.get('/api/diagnosis/history').expect(200);
    assert.equal(history.body.data.length, 1);
    assert.equal(history.body.data[0].severity, 'high');

    const url = `/api/diagnosis/${body.data._id}`;
    await agent.get(url).expect(200);
    await agent.get('/api/diagnosis/not-an-id').expect(400);
    await request(app).get(url).expect(401);
    await (await register('other')).agent.get(url).expect(404);
  });

  it('finds nearby mechanics and lets only admins add them', async () => {
    const mechanic = {
      name: 'Garage',
      bio: 'A garage',
      location: { type: 'Point', coordinates: [78.48, 17.38] },
      contact: { phone: '+1-555-0100' }
    };
    const agent = await login();
    const create = () => agent.post('/api/mechanics').send(mechanic);
    await create().expect(403);
    await mongoose.model('User').updateOne({ email: 'some.one+car@example.com' }, { role: 'admin' });
    await create().expect(201);

    const near = (q) => request(app).get('/api/mechanics/nearby').query(q);
    assert.equal((await near({ latitude: 17.38, longitude: 78.48 }).expect(200)).body.count, 1);
    assert.equal((await near({ latitude: 0, longitude: 0 }).expect(200)).body.count, 0);
    await near({ latitude: 'abc', longitude: 1 }).expect(400);
  });
});

describe('connection settings', { skip: testUri ? false : 'TEST_MONGODB_URI is not set' }, () => {
  const { default: connectDB, getDBStatus } = db;
  after(() => mongoose.disconnect());

  const use = async (uri) => {
    await mongoose.disconnect();
    process.env.MONGODB_URI = uri;
  };

  it('uses its own database when the connection string names none', async () => {
    await use(` ${new URL('/?retryWrites=true', testUri)} `);
    assert.equal((await connectDB()).name, 'car-first-aid');
    await use(new URL('/car-first-aid-test', testUri).toString());
    assert.equal((await connectDB()).name, 'car-first-aid-test');
  });

  it('says what is wrong with a bad connection string', async () => {
    await use('not a connection string');
    assert.match(await getDBStatus(), /not a valid/);
    const { host } = new URL(testUri);
    await use(`mongodb://someone:wrong@${host}/`);
    assert.match(await getDBStatus(), /wrong username or password/);
  });
});

describe('address used in emails', () => {
  const names = ['APP_URL', 'NODE_ENV', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_PROJECT_PRODUCTION_URL'];
  const saved = Object.fromEntries(names.map((n) => [n, process.env[n]]));
  const withEnv = (env) => {
    for (const n of names) delete process.env[n];
    Object.assign(process.env, env);
    return getAppUrl();
  };
  after(() => {
    for (const n of names) {
      if (saved[n] === undefined) delete process.env[n];
      else process.env[n] = saved[n];
    }
  });

  it('comes from the configuration', () => {
    const vercel = { NODE_ENV: 'production', VERCEL_URL: 'a-1.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'a.example' };
    assert.equal(withEnv({ ...vercel, VERCEL_ENV: 'production' }), 'https://a.example');
    assert.equal(withEnv({ ...vercel, VERCEL_ENV: 'preview' }), 'https://a-1.vercel.app');
    assert.equal(withEnv({ ...vercel, APP_URL: 'https://b.example/' }), 'https://b.example');
    assert.equal(withEnv({ NODE_ENV: 'production' }), null);
  });
});
