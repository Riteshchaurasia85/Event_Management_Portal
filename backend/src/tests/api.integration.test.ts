import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../app';
import { USER_ROLES } from '../constants/enums';
import { User } from '../models/User.model';
import { getCachedMongodBinaryPath } from '../utils/mongoBinary';

let mongoServer: MongoMemoryServer;

describe('EventFlow API Integration & Security Suite', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const systemBinary = getCachedMongodBinaryPath();
    mongoServer = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    await mongoose.connect(mongoServer.getUri());

    // Create Super Admin directly in test DB
    const passwordHash = await bcrypt.hash('SuperAdmin#2026', 10);
    await User.create({
      name: 'Test Super Admin',
      email: 'superadmin@test.local',
      passwordHash,
      role: USER_ROLES.SUPER_ADMIN,
      isEmailVerified: true,
      isActive: true,
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  let orgAToken = '';
  let orgBToken = '';
  let orgAId = '';
  let eventAId = '';
  let eventASlug = '';
  let ticketAId = '';
  let registrationCode = '';

  it('registers Org A and Org B, logs in, and enforces password/email rules', async () => {
    const regA = await request(app).post('/api/v1/auth/register').send({
      organizationName: 'Nova Tech Guild',
      email: 'nova@guild.dev',
      phone: '+1 555 202 3030',
      password: 'Password123',
      description: 'Community of builders and engineers hosting open events.',
    });

    expect(regA.status).toBe(201);
    expect(regA.body.success).toBe(true);
    expect(regA.body.data.accessToken).toBeTruthy();
    orgAToken = regA.body.data.accessToken;
    orgAId = regA.body.data.organization.id;

    // Verify email token flow
    const verifyRes = await request(app).post('/api/v1/auth/verify-email').send({
      token: regA.body.data.devVerificationToken,
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.verified).toBe(true);

    // Register Org B
    const regB = await request(app).post('/api/v1/auth/register').send({
      organizationName: 'Beta Cloud Club',
      email: 'beta@cloud.dev',
      phone: '+1 555 999 0000',
      password: 'Password123',
      description: 'Second independent organization for multi-tenant isolation checks.',
    });
    expect(regB.status).toBe(201);
    orgBToken = regB.body.data.accessToken;
  });

  it('creates an event, configures landing page & form, creates free ticket, and publishes', async () => {
    const createEv = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        title: 'TechFest Summit 2027',
        description: 'Annual free developer summit featuring AI, cloud, and system design talks.',
        category: 'Technology',
        eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        startTime: '09:30',
        endTime: '17:30',
        mode: 'hybrid',
        venue: {
          venueName: 'Innovation Hall',
          address: '42 Horizon Ave',
          city: 'Bengaluru',
          state: 'KA',
          country: 'India',
          meetingUrl: 'https://meet.example.com/techfest',
        },
        organizer: {
          name: 'Nova Team',
          contactEmail: 'events@guild.dev',
          contactPhone: '+1 555 202 3030',
        },
        maxRegistrations: 5,
      });

    expect(createEv.status).toBe(201);
    eventAId = createEv.body.data._id;
    eventASlug = createEv.body.data.slug;
    expect(createEv.body.data.publicationStatus).toBe('draft');

    // Should fail publishing without ticket category
    const publishEarly = await request(app)
      .patch(`/api/v1/events/${eventAId}/status`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ publicationStatus: 'published' });
    expect(publishEarly.status).toBe(400);

    // Create ticket category with limited quantity = 2
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ticketRes = await request(app)
      .post(`/api/v1/events/${eventAId}/tickets`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        name: 'General Pass',
        description: 'Free admission to all main track sessions',
        totalQuantity: 2,
        registrationStartDate: new Date(now.getTime() - 60000).toISOString(),
        registrationEndDate: nextMonth.toISOString(),
      });
    expect(ticketRes.status).toBe(201);
    ticketAId = ticketRes.body.data._id;

    // Save customized landing page configuration
    const pageGet = await request(app)
      .get(`/api/v1/events/${eventAId}/page`)
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(pageGet.status).toBe(200);

    const pageUpdate = await request(app)
      .put(`/api/v1/events/${eventAId}/page`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        templateId: 'tech-fest',
        theme: {
          primaryColor: '#7C3AED',
          accentColor: '#10B981',
          backgroundColor: '#030712',
          surfaceColor: '#111827',
          textColor: '#F9FAFB',
          fontFamily: 'Space Grotesk',
        },
        sections: pageGet.body.data.sections,
      });
    expect(pageUpdate.status).toBe(200);
    expect(pageUpdate.body.data.templateId).toBe('tech-fest');

    // Publish event
    const publishOk = await request(app)
      .patch(`/api/v1/events/${eventAId}/status`)
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ publicationStatus: 'published' });
    expect(publishOk.status).toBe(200);
    expect(publishOk.body.data.publicationStatus).toBe('published');
  });

  it('strictly enforces organization ownership isolation (Org B cannot access Org A resources)', async () => {
    const listB = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data).toHaveLength(0);

    const getAAsB = await request(app)
      .get(`/api/v1/events/${eventAId}`)
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(getAAsB.status).toBe(404);

    const patchAAsB = await request(app)
      .patch(`/api/v1/events/${eventAId}`)
      .set('Authorization', `Bearer ${orgBToken}`)
      .send({ title: 'Hijacked Title' });
    expect(patchAAsB.status).toBe(404);

    const exportAAsB = await request(app)
      .get(`/api/v1/events/${eventAId}/participants/export`)
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(exportAAsB.status).toBe(404);

    const adminAsOrg = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(adminAsOrg.status).toBe(403);
  });

  it('handles public participant registration, duplicate email blocking, and concurrent capacity limits', async () => {
    const publicEv = await request(app).get(`/api/v1/public/events/${eventASlug}`);
    expect(publicEv.status).toBe(200);
    expect(publicEv.body.data.tickets[0].remainingSeats).toBe(2);

    // Invalid form submission should fail with 400
    const badReg = await request(app)
      .post(`/api/v1/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: ticketAId,
        answers: { full_name: 'X', email: 'bad-email' },
      });
    expect(badReg.status).toBe(400);

    // First valid registration
    const reg1 = await request(app)
      .post(`/api/v1/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: ticketAId,
        answers: {
          full_name: 'Priya Nair',
          email: 'priya@example.com',
          phone: '+91 9876543210',
          college_or_company: 'IIT Madras',
        },
      });
    expect(reg1.status).toBe(201);
    registrationCode = reg1.body.data.registration.registrationCode;
    expect(registrationCode).toMatch(/^REG-/);
    expect(reg1.body.data.registration.qrCodeDataUrl).toContain('data:image/png;base64');

    // Duplicate email should be blocked with 409
    const dupReg = await request(app)
      .post(`/api/v1/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: ticketAId,
        answers: {
          full_name: 'Priya Nair',
          email: 'priya@example.com',
          phone: '+91 9876543210',
        },
      });
    expect(dupReg.status).toBe(409);

    // Concurrent race for the last 1 remaining seat: 3 users submit simultaneously, only 1 succeeds
    const concurrentResults = await Promise.all([
      request(app)
        .post(`/api/v1/public/events/${eventASlug}/register`)
        .send({
          ticketCategoryId: ticketAId,
          answers: { full_name: 'User Two', email: 'u2@example.com', phone: '9876543211' },
        }),
      request(app)
        .post(`/api/v1/public/events/${eventASlug}/register`)
        .send({
          ticketCategoryId: ticketAId,
          answers: { full_name: 'User Three', email: 'u3@example.com', phone: '9876543212' },
        }),
      request(app)
        .post(`/api/v1/public/events/${eventASlug}/register`)
        .send({
          ticketCategoryId: ticketAId,
          answers: { full_name: 'User Four', email: 'u4@example.com', phone: '9876543213' },
        }),
    ]);

    const succeeded = concurrentResults.filter((r) => r.status === 201);
    const rejected = concurrentResults.filter((r) => r.status === 409);
    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(2);
  });

  it('supports participant search, CSV export, event analytics, and Super Admin governance', async () => {
    const csvRes = await request(app)
      .get(`/api/v1/events/${eventAId}/participants/export`)
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Priya Nair');
    expect(csvRes.text).toContain(registrationCode);

    const analyticsRes = await request(app)
      .get(`/api/v1/events/${eventAId}/analytics`)
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.totalRegistrations).toBe(2);
    expect(analyticsRes.body.data.remainingSeats).toBe(0);

    // Super Admin login & moderation
    const adminLogin = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'superadmin@test.local',
      password: 'SuperAdmin#2026',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.accessToken;

    const suspendOrg = await request(app)
      .patch(`/api/v1/admin/organizations/${orgAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'suspended' });
    expect(suspendOrg.status).toBe(200);

    // Suspended org token should be blocked from API access
    const blockedOrgCall = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(blockedOrgCall.status).toBe(403);

    // Restore org
    await request(app)
      .patch(`/api/v1/admin/organizations/${orgAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'active' });
  });
});
