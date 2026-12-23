import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
delete process.env.MONGODB_URI;
delete process.env.JWT_SECRET;
delete process.env.AI_BASE_URL;

const { default: app } = await import('../app.js');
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

  it('diagnoses as a guest when the token cannot be checked', async () => {
    await request(app).post('/api/ai-diagnose').set('Authorization', 'Bearer x').send(problem).expect(200);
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
  let token;
  const auth = (req, t = token) => req.set('Authorization', `Bearer ${t}`);

  before(async () => {
    process.env.JWT_SECRET = 'test-secret';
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

  it('registers without letting the caller choose a role', async () => {
    const user = { name: 'Test', email: 'Some.One+car@Example.com', password: 'secret1', role: 'admin' };
    const { body } = await request(app).post('/api/auth/register').send(user).expect(201);
    assert.equal(body.data.role, 'user');
    assert.equal(body.data.password, undefined);
    token = body.token;
    await request(app).post('/api/auth/register').send(user).expect(409);
  });

  it('logs in and rejects bad credentials', async () => {
    const login = (password) =>
      request(app).post('/api/auth/login').send({ email: 'some.one+car@example.com', password });
    await login('secret1').expect(200);
    await login('wrong').expect(401);
    await login({ $ne: null }).expect(400);
    const { body } = await auth(request(app).get('/api/auth/profile')).expect(200);
    assert.ok(body.data.createdAt);
    await auth(request(app).get('/api/auth/profile'), 'bad').expect(401);
  });

  it('saves diagnoses to the history of the logged-in user only', async () => {
    const { body } = await auth(request(app).post('/api/ai-diagnose')).send(problem).expect(200);
    assert.equal(body.data.saved, true);

    const history = await auth(request(app).get('/api/diagnosis/history')).expect(200);
    assert.equal(history.body.data.length, 1);
    assert.equal(history.body.data[0].severity, 'high');

    const url = `/api/diagnosis/${body.data._id}`;
    await auth(request(app).get(url)).expect(200);
    await auth(request(app).get('/api/diagnosis/not-an-id')).expect(400);
    await request(app).get(url).expect(401);

    const other = await request(app)
      .post('/api/auth/register').send({ name: 'Other', email: 'o@example.com', password: 'secret1' });
    await auth(request(app).get(url), other.body.token).expect(404);
  });

  it('finds nearby mechanics and lets only admins add them', async () => {
    const mechanic = {
      name: 'Garage',
      bio: 'A garage',
      location: { type: 'Point', coordinates: [78.48, 17.38] },
      contact: { phone: '+1-555-0100' }
    };
    const create = () => auth(request(app).post('/api/mechanics')).send(mechanic);
    await create().expect(403);
    await mongoose.model('User').updateOne({ email: 'some.one+car@example.com' }, { role: 'admin' });
    await create().expect(201);

    const near = (q) => request(app).get('/api/mechanics/nearby').query(q);
    assert.equal((await near({ latitude: 17.38, longitude: 78.48 }).expect(200)).body.count, 1);
    assert.equal((await near({ latitude: 0, longitude: 0 }).expect(200)).body.count, 0);
    await near({ latitude: 'abc', longitude: 1 }).expect(400);
  });
});
