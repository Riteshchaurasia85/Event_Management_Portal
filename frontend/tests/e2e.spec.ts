import { expect, test } from '@playwright/test';

test.describe('EventFlow End-to-End Platform Workflow', () => {
  test('organization creates & publishes event, visitor registers and receives QR pass, admin verifies', async ({
    page,
  }) => {
    const uniqueSuffix = Date.now();
    const orgEmail = `org-${uniqueSuffix}@eventflow.test`;
    const orgName = `Playwright Guild ${uniqueSuffix}`;
    const eventTitle = `AI Innovation Expo ${uniqueSuffix}`;

    // 1. Register Organization
    await page.goto('/register');
    await page.getByPlaceholder('e.g. Acme Developer Community').fill(orgName);
    await page.getByPlaceholder('team@acme.org').fill(orgEmail);
    await page.getByPlaceholder('+1 555 234 5678').fill('+1 555 818 9090');
    await page.getByPlaceholder('Min 8 chars, upper, lower, number').fill('StrongPass123');
    await page
      .getByPlaceholder('Tell participants about your organization and the events you host...')
      .fill('Automated E2E verification organization hosting free community events.');

    await page.getByRole('button', { name: /Create Organization Account/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Organization Dashboard' })).toBeVisible();

    // 2. Create Event via 4-Step Wizard
    await page.getByRole('link', { name: /Quick Create Event/i }).click();
    await page.waitForURL('**/events/new');

    await page.getByPlaceholder('e.g. TechFest Summit 2027').fill(eventTitle);
    await page
      .getByPlaceholder('Describe the agenda, speakers, and who should attend...')
      .fill('Full-day hands-on summit covering Next.js, Node.js, and scalable cloud architecture.');
    await page.getByRole('button', { name: /Next Step/i }).click();

    await page.getByPlaceholder('Grand Auditorium').fill('Vertex Convention Center');
    await page.getByPlaceholder('City').fill('Hyderabad');
    await page.getByRole('button', { name: /Next Step/i }).click();

    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Save Event Draft & Continue/i }).click();
    await page.waitForURL('**/events/*', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: eventTitle })).toBeVisible();

    const eventDetailUrl = page.url();
    const eventId = eventDetailUrl.split('/events/')[1];

    // 3. Customize Landing Page Builder
    await page.goto(`/events/${eventId}/builder`);
    await expect(page.getByRole('heading', { name: 'Landing Page Builder' })).toBeVisible();
    await page.getByRole('button', { name: /Save Page/i }).click();
    await expect(page.getByText('Landing page configuration saved!')).toBeVisible();

    // 4. Add a Free Ticket Category
    await page.goto(`/events/${eventId}/tickets`);
    await page.getByRole('button', { name: /Create Free Ticket Tier/i }).click();
    await page.getByPlaceholder('e.g. General Pass, Student Pass, VIP Pass').fill('General Free Pass');
    await page.getByRole('button', { name: 'Create Ticket' }).click();
    await expect(page.getByText('General Free Pass')).toBeVisible();

    // 5. Publish Event & Navigate to Public URL
    await page.goto(`/events/${eventId}`);
    await page.getByRole('button', { name: /Publish Event/i }).click();
    await expect(page.getByText('published', { exact: true }).first()).toBeVisible();

    const slugText = await page.locator('code').first().innerText();
    const publicPath = slugText.trim();

    // 6. Visitor Public Registration (No Login Required — open in fresh context)
    const visitorContext = await page.context().browser()!.newContext();
    const visitorPage = await visitorContext.newPage();
    await visitorPage.goto(publicPath);

    await expect(visitorPage.getByRole('heading', { name: eventTitle })).toBeVisible();
    await expect(visitorPage.getByText('General Free Pass')).toBeVisible();

    await visitorPage.getByPlaceholder('Enter your full name').fill('Ananya Verma');
    await visitorPage.getByPlaceholder('you@example.com').fill(`ananya-${uniqueSuffix}@example.com`);
    await visitorPage.getByPlaceholder('+1 (555) 123-4567').fill('+91 9988776655');
    await visitorPage.getByRole('button', { name: /Complete Free Registration/i }).click();

    await expect(visitorPage.getByRole('heading', { name: /Registration Confirmed/i })).toBeVisible();
    await expect(visitorPage.getByText(/REG-/)).toBeVisible();
    await expect(visitorPage.locator('img[alt*="QR code"]')).toBeVisible();
    await visitorContext.close();

    // 7. Verify Participant Appears in Organizer Dashboard
    await page.goto(`/events/${eventId}/participants`);
    await expect(page.getByText('Ananya Verma')).toBeVisible();
  });
});
