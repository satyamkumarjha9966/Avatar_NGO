import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { getOrganizationSettings } from '../modules/settings/settings.service.js';
import { CmsPageModel } from '../modules/cms/cms-page.model.js';

describe('Public & CMS API', () => {
  const app = createApp();

  beforeAll(async () => {
    await getOrganizationSettings();
    await CmsPageModel.findOneAndUpdate(
      { slug: 'test-about' },
      {
        pageType: 'about',
        slug: 'test-about',
        title: { en: 'Test About' },
        content: { en: '<p>Test content</p>' },
        status: 'published',
        publishedAt: new Date(),
      },
      { upsert: true },
    );
  });

  it('GET /api/v1/public/settings returns organization settings', async () => {
    const res = await request(app).get('/api/v1/public/settings');
    expect(res.status).toBe(200);
    expect(res.body.data.name.en).toBeDefined();
  });

  it('GET /api/v1/public/home returns homepage data', async () => {
    const res = await request(app).get('/api/v1/public/home');
    expect(res.status).toBe(200);
    expect(res.body.data.impactStats).toBeDefined();
  });

  it('GET /api/v1/public/pages/:slug returns published page', async () => {
    const res = await request(app).get('/api/v1/public/pages/test-about');
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe('test-about');
  });

  it('GET /api/v1/public/sitemap returns sitemap data', async () => {
    const res = await request(app).get('/api/v1/public/sitemap');
    expect(res.status).toBe(200);
    expect(res.body.data.static).toContain('/');
  });

  it('GET /api/v1/cms/pages requires authentication', async () => {
    const res = await request(app).get('/api/v1/cms/pages');
    expect(res.status).toBe(401);
  });
});
