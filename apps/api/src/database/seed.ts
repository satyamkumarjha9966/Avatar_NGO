import { PERMISSIONS, ROLE_PERMISSIONS, ROLES } from '@avataar/shared-config';
import type { RoleName } from '@avataar/shared-config';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { connectDatabase } from './connection.js';
import { PermissionModel } from '../modules/roles/permission.model.js';
import { RoleModel } from '../modules/roles/role.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { hashPassword } from '../utils/crypto.js';
import { getOrganizationSettings } from '../modules/settings/settings.service.js';
import { CmsPageModel } from '../modules/cms/cms-page.model.js';
import { BlogPostModel, NewsPostModel } from '../modules/cms/blog-post.model.js';
import {
  TeamMemberModel,
  FaqModel,
  TestimonialModel,
  GalleryModel,
  SuccessStoryModel,
  PublicEventModel,
  PartnerModel,
  VideoModel,
} from '../modules/cms/content.models.js';
import { MembershipPlanModel } from '../modules/membership/membership-plan.model.js';
import { MembershipApplicationModel } from '../modules/membership/membership-application.model.js';
import { CrowdfundingCampaignModel } from '../modules/campaigns/campaign.model.js';
import { ProgramModel } from '../modules/programs/program.model.js';
import { ProjectModel } from '../modules/programs/project.model.js';
import { BeneficiaryModel } from '../modules/programs/beneficiary.model.js';
import { encrypt } from '../utils/encryption.js';
import { FundModel } from '../modules/finance/fund.model.js';
import { AccountModel } from '../modules/finance/account.model.js';
import { BudgetModel } from '../modules/finance/budget.model.js';
import { ExpenseModel } from '../modules/finance/expense.model.js';
import { VolunteerOpportunityModel } from '../modules/volunteers/volunteer-opportunity.model.js';
import { VolunteerApplicationModel } from '../modules/volunteers/volunteer-application.model.js';
import { MeetingModel } from '../modules/meetings/meeting.model.js';
import { MeetingAgendaModel } from '../modules/meetings/meeting-agenda.model.js';
import { seedNotificationTemplates } from '../modules/notifications/notification.service.js';

const PERMISSION_META: Record<string, { name: string; category: string }> = {
  'users.view': { name: 'View Users', category: 'Users' },
  'users.create': { name: 'Create Users', category: 'Users' },
  'users.update': { name: 'Update Users', category: 'Users' },
  'users.deactivate': { name: 'Deactivate Users', category: 'Users' },
  'roles.view': { name: 'View Roles', category: 'Roles' },
  'roles.manage': { name: 'Manage Roles', category: 'Roles' },
  'members.view': { name: 'View Members', category: 'Members' },
  'members.review': { name: 'Review Members', category: 'Members' },
  'members.approve': { name: 'Approve Members', category: 'Members' },
  'members.reject': { name: 'Reject Members', category: 'Members' },
  'members.renew': { name: 'Renew Members', category: 'Members' },
  'members.export': { name: 'Export Members', category: 'Members' },
  'volunteers.view': { name: 'View Volunteers', category: 'Volunteers' },
  'volunteers.review': { name: 'Review Volunteers', category: 'Volunteers' },
  'volunteers.assign': { name: 'Assign Volunteers', category: 'Volunteers' },
  'beneficiaries.view': { name: 'View Beneficiaries', category: 'Beneficiaries' },
  'beneficiaries.create': { name: 'Create Beneficiaries', category: 'Beneficiaries' },
  'beneficiaries.update': { name: 'Update Beneficiaries', category: 'Beneficiaries' },
  'beneficiaries.view_sensitive': { name: 'View Sensitive Beneficiary Data', category: 'Beneficiaries' },
  'programs.view': { name: 'View Programs', category: 'Programs' },
  'programs.create': { name: 'Create Programs', category: 'Programs' },
  'programs.update': { name: 'Update Programs', category: 'Programs' },
  'programs.publish': { name: 'Publish Programs', category: 'Programs' },
  'donations.view': { name: 'View Donations', category: 'Donations' },
  'donations.create_offline': { name: 'Create Offline Donations', category: 'Donations' },
  'donations.verify': { name: 'Verify Donations', category: 'Donations' },
  'donations.refund': { name: 'Refund Donations', category: 'Donations' },
  'donations.export': { name: 'Export Donations', category: 'Donations' },
  'finance.view': { name: 'View Finance', category: 'Finance' },
  'expenses.create': { name: 'Create Expenses', category: 'Finance' },
  'expenses.approve': { name: 'Approve Expenses', category: 'Finance' },
  'budgets.manage': { name: 'Manage Budgets', category: 'Finance' },
  'reconciliation.manage': { name: 'Manage Reconciliation', category: 'Finance' },
  'cms.view': { name: 'View CMS', category: 'CMS' },
  'cms.create': { name: 'Create CMS Content', category: 'CMS' },
  'cms.publish': { name: 'Publish CMS Content', category: 'CMS' },
  'reports.view': { name: 'View Reports', category: 'Reports' },
  'reports.export': { name: 'Export Reports', category: 'Reports' },
  'audit.view': { name: 'View Audit Logs', category: 'Audit' },
  'settings.manage': { name: 'Manage Settings', category: 'Settings' },
  'meetings.view': { name: 'View Meetings', category: 'Meetings' },
  'meetings.create': { name: 'Create Meetings', category: 'Meetings' },
  'meetings.update': { name: 'Update Meetings', category: 'Meetings' },
  'meetings.manage_documents': { name: 'Manage Governance Documents', category: 'Meetings' },
};

const ROLE_DISPLAY: Record<RoleName, string> = {
  super_admin: 'Super Admin',
  ngo_admin: 'NGO Admin',
  finance_manager: 'Finance Manager',
  program_manager: 'Program Manager',
  volunteer_coordinator: 'Volunteer Coordinator',
  content_manager: 'Content Manager',
  auditor: 'Auditor',
  staff: 'Staff',
  member: 'Member',
  volunteer: 'Volunteer',
  donor: 'Donor',
  beneficiary: 'Beneficiary',
};

async function seedPermissions(): Promise<void> {
  for (const key of PERMISSIONS) {
    const meta = PERMISSION_META[key];
    await PermissionModel.findOneAndUpdate(
      { key },
      {
        key,
        name: meta?.name ?? key,
        description: meta?.name ?? key,
        category: meta?.category ?? 'General',
        isSystem: true,
      },
      { upsert: true, new: true },
    );
  }
  logger.info({ count: PERMISSIONS.length }, 'Permissions seeded');
}

async function seedRoles(): Promise<void> {
  for (const roleName of ROLES) {
    await RoleModel.findOneAndUpdate(
      { name: roleName },
      {
        name: roleName,
        displayName: ROLE_DISPLAY[roleName],
        description: `${ROLE_DISPLAY[roleName]} role`,
        permissions: [...ROLE_PERMISSIONS[roleName]],
        isSystem: true,
        isActive: true,
      },
      { upsert: true, new: true },
    );
  }
  logger.info({ count: ROLES.length }, 'Roles seeded');
}

async function seedSuperAdmin(): Promise<void> {
  const superAdminRole = await RoleModel.findOne({ name: 'super_admin' });
  if (!superAdminRole) {
    throw new Error('Super admin role not found after seeding.');
  }

  const existing = await UserModel.findOne({ email: env.SEED_SUPER_ADMIN_EMAIL });
  if (existing) {
    logger.info({ email: env.SEED_SUPER_ADMIN_EMAIL }, 'Super admin already exists');
    return;
  }

  const passwordHash = await hashPassword(env.SEED_SUPER_ADMIN_PASSWORD);
  await UserModel.create({
    name: env.SEED_SUPER_ADMIN_NAME,
    email: env.SEED_SUPER_ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    roles: [superAdminRole._id],
    emailVerified: true,
    isActive: true,
    mustChangePassword: true,
    preferredLanguage: 'en',
  });

  logger.info({ email: env.SEED_SUPER_ADMIN_EMAIL }, 'Super admin created (must change password on first login)');
}

async function seedDemoCmsData(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;

  await getOrganizationSettings();

  const aboutExists = await CmsPageModel.findOne({ slug: 'about-us' });
  if (!aboutExists) {
    await CmsPageModel.create({
      pageType: 'about',
      slug: 'about-us',
      title: { en: 'About Us', hi: 'हमारे बारे में' },
      content: {
        en: '<p>Avataar is a non-profit organization dedicated to transforming lives through education, healthcare, and community development.</p>',
        hi: '<p>अवतार एक गैर-लाभकारी संगठन है जो शिक्षा, स्वास्थ्य और सामुदायिक विकास के माध्यम से जीवन बदलने के लिए समर्पित है।</p>',
      },
      excerpt: { en: 'Learn about our mission and journey.', hi: 'हमारे मिशन और यात्रा के बारे में जानें।' },
      status: 'published',
      publishedAt: new Date(),
    });

    await CmsPageModel.create({
      pageType: 'mission',
      slug: 'mission-vision',
      title: { en: 'Mission & Vision', hi: 'मिशन और दृष्टि' },
      content: {
        en: '<h2>Our Mission</h2><p>To empower communities through sustainable development programs.</p><h2>Our Vision</h2><p>A world where every individual has access to education, healthcare, and opportunity.</p>',
        hi: '<h2>हमारा मिशन</h2><p>सतत विकास कार्यक्रमों के माध्यम से समुदायों को सशक्त बनाना।</p>',
      },
      status: 'published',
      publishedAt: new Date(),
    });

    const policyPages = [
      { slug: 'our-story', title: { en: 'Our Story', hi: 'हमारी कहानी' }, content: { en: '<p>Founded in 2010, Avataar began as a small community initiative in Jaipur. Today we operate across 120+ villages, transforming lives through education, healthcare, and livelihood programs.</p>', hi: '<p>2010 में स्थापित, अवतार आज 120+ गांवों में कार्य करता है।</p>' } },
      { slug: 'privacy-policy', title: { en: 'Privacy Policy', hi: 'गोपनीयता नीति' }, content: { en: '<p>We respect your privacy. Personal data collected through donations, membership, and volunteer applications is used only for NGO operations and compliance.</p>', hi: '<p>हम आपकी गोपनीयता का सम्मान करते हैं।</p>' } },
      { slug: 'terms-and-conditions', title: { en: 'Terms & Conditions', hi: 'नियम और शर्तें' }, content: { en: '<p>By using the Avataar website and services, you agree to these terms. Donations are non-refundable except as stated in our refund policy.</p>', hi: '<p>अवतार वेबसाइट का उपयोग करके आप इन शर्तों से सहमत होते हैं।</p>' } },
      { slug: 'refund-policy', title: { en: 'Refund & Cancellation Policy', hi: 'रिफंड नीति' }, content: { en: '<p>Donations are generally non-refundable. Membership fees may be refunded within 7 days if no benefits were availed. Contact finance@example.org for requests.</p>', hi: '<p>दान आमतौर पर वापसी योग्य नहीं हैं।</p>' } },
      { slug: 'partner-with-us', title: { en: 'Partner With Us', hi: 'हमारे साथ जुड़ें' }, content: { en: '<p>We welcome corporate CSR partnerships, NGO collaborations, and institutional support. Email partnerships@example.org to discuss opportunities.</p>', hi: '<p>हम कॉर्पोरेट और संस्थागत साझेदारी का स्वागत करते हैं।</p>' } },
      { slug: 'financial-transparency', title: { en: 'Financial Transparency', hi: 'वित्तीय पारदर्शिता' }, content: { en: '<p>Avataar maintains full financial transparency. 85% of funds go directly to programs. View our annual reports and audit summaries below.</p>', hi: '<p>अवतार पूर्ण वित्तीय पारदर्शिता बनाए रखता है।</p>' } },
      { slug: 'annual-reports', title: { en: 'Annual Reports', hi: 'वार्षिक रिपोर्ट' }, content: { en: '<ul><li><a href="#">Annual Report FY 2024-25 (PDF)</a></li><li><a href="#">Annual Report FY 2023-24 (PDF)</a></li><li><a href="#">Annual Report FY 2022-23 (PDF)</a></li></ul>', hi: '<ul><li>वार्षिक रिपोर्ट FY 2024-25</li></ul>' } },
      { slug: 'audit-reports', title: { en: 'Audit Reports', hi: 'ऑडिट रिपोर्ट' }, content: { en: '<ul><li><a href="#">Statutory Audit Report FY 2024-25 (PDF)</a></li><li><a href="#">Internal Audit Summary FY 2024-25 (PDF)</a></li></ul>', hi: '<ul><li>सांविधिक ऑडिट रिपोर्ट</li></ul>' } },
      { slug: 'policies', title: { en: 'Policies', hi: 'नीतियां' }, content: { en: '<ul><li><a href="/privacy-policy">Privacy Policy</a></li><li><a href="/terms">Terms & Conditions</a></li><li><a href="/refund-policy">Refund Policy</a></li><li><a href="/financial-transparency">Financial Transparency</a></li></ul>', hi: '<ul><li><a href="/privacy-policy">गोपनीयता नीति</a></li></ul>' } },
      { slug: 'impact', title: { en: 'Our Impact', hi: 'हमारा प्रभाव' }, content: { en: '<p>Over 10,000 lives impacted across education, healthcare, and women empowerment programs. 500+ active volunteers. 120+ villages reached.</p>', hi: '<p>10,000+ जीवन प्रभावित।</p>' } },
    ];
    for (const page of policyPages) {
      await CmsPageModel.create({ pageType: 'custom', ...page, status: 'published', publishedAt: new Date() });
    }
  }

  if ((await BlogPostModel.countDocuments()) === 0) {
    await BlogPostModel.create({
      slug: 'welcome-to-avataar',
      title: { en: 'Welcome to Avataar', hi: 'अवतार में आपका स्वागत है' },
      excerpt: { en: 'Introducing our NGO platform.', hi: 'हमारे एनजीओ प्लेटफॉर्म का परिचय।' },
      content: { en: '<p>We are excited to launch Avataar — a comprehensive platform for NGO management.</p>', hi: '<p>हम अवतार लॉन्च करने के लिए उत्साहित हैं।</p>' },
      author: 'Avataar Team',
      status: 'published',
      publishedAt: new Date(),
    });
  }

  if ((await NewsPostModel.countDocuments()) === 0) {
    await NewsPostModel.create({
      slug: 'annual-impact-report-2025',
      title: { en: 'Annual Impact Report 2025', hi: 'वार्षिक प्रभाव रिपोर्ट 2025' },
      excerpt: { en: 'Highlights from our work this year.', hi: 'इस वर्ष के हमारे कार्य की मुख्य बातें।' },
      content: { en: '<p>We served over 10,000 beneficiaries across 25 programs.</p>', hi: '<p>हमने 25 कार्यक्रमों में 10,000 से अधिक लाभार्थियों की सेवा की।</p>' },
      status: 'published',
      publishedAt: new Date(),
    });
  }

  if ((await TeamMemberModel.countDocuments()) === 0) {
    await TeamMemberModel.create([
      { name: { en: 'Dr. Priya Sharma', hi: 'डॉ. प्रिया शर्मा' }, role: { en: 'Executive Director', hi: 'कार्यकारी निदेशक' }, memberType: 'management', sortOrder: 1, isPublished: true, bio: { en: '<p>20+ years in social development.</p>', hi: '<p>20+ वर्षों का अनुभव।</p>' } },
      { name: { en: 'Amit Patel', hi: 'अमित पटेल' }, role: { en: 'Program Director', hi: 'कार्यक्रम निदेशक' }, memberType: 'management', sortOrder: 2, isPublished: true },
      { name: { en: 'Rajesh Kumar', hi: 'राजेश कुमार' }, role: { en: 'Board Chair', hi: 'बोर्ड अध्यक्ष' }, memberType: 'board', sortOrder: 1, isPublished: true },
      { name: { en: 'Sunita Devi', hi: 'सुनीता देवी' }, role: { en: 'Board Member', hi: 'बोर्ड सदस्य' }, memberType: 'board', sortOrder: 2, isPublished: true },
      { name: { en: 'Vikram Singh', hi: 'विक्रम सिंह' }, role: { en: 'Board Member', hi: 'बोर्ड सदस्य' }, memberType: 'board', sortOrder: 3, isPublished: true },
    ]);
  }

  if ((await GalleryModel.countDocuments()) === 0) {
    await GalleryModel.create({
      title: { en: 'Field Work Gallery', hi: 'फील्ड कार्य गैलरी' },
      description: { en: 'Moments from our programs across India.', hi: 'हमारे कार्यक्रमों की झलकियां।' },
      images: [
        { url: 'https://picsum.photos/seed/avataar1/600/400', caption: { en: 'Education program', hi: 'शिक्षा कार्यक्रम' }, sortOrder: 1 },
        { url: 'https://picsum.photos/seed/avataar2/600/400', caption: { en: 'Health camp', hi: 'स्वास्थ्य शिविर' }, sortOrder: 2 },
        { url: 'https://picsum.photos/seed/avataar3/600/400', caption: { en: 'Volunteer drive', hi: 'स्वयंसेवक अभियान' }, sortOrder: 3 },
        { url: 'https://picsum.photos/seed/avataar4/600/400', caption: { en: 'Women empowerment', hi: 'महिला सशक्तिकरण' }, sortOrder: 4 },
        { url: 'https://picsum.photos/seed/avataar5/600/400', caption: { en: 'Community meeting', hi: 'सामुदायिक बैठक' }, sortOrder: 5 },
        { url: 'https://picsum.photos/seed/avataar6/600/400', caption: { en: 'School supplies', hi: 'स्कूल सामग्री' }, sortOrder: 6 },
      ],
      isPublished: true,
    });
  }

  if ((await PublicEventModel.countDocuments()) === 0) {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    await PublicEventModel.create([
      {
        slug: 'annual-fundraising-gala-2026',
        title: { en: 'Annual Fundraising Gala 2026', hi: 'वार्षिक फंडरेज़िंग गाला 2026' },
        excerpt: { en: 'Join us for an evening of inspiration and giving.', hi: 'प्रेरणा और दान की शाम में शामिल हों।' },
        description: { en: '<p>Our flagship fundraising event featuring beneficiary stories, live performances, and silent auction.</p>', hi: '<p>हमारा प्रमुख फंडरेज़िंग कार्यक्रम।</p>' },
        location: 'Jaipur Convention Centre',
        startDate: nextMonth,
        isPublished: true,
      },
      {
        slug: 'volunteer-orientation-day',
        title: { en: 'Volunteer Orientation Day', hi: 'स्वयंसेवक ओरिएंटेशन दिवस' },
        excerpt: { en: 'New volunteer onboarding and training session.', hi: 'नए स्वयंसेवकों के लिए प्रशिक्षण।' },
        description: { en: '<p>Learn about our programs and how you can contribute your time and skills.</p>', hi: '<p>हमारे कार्यक्रमों के बारे में जानें।</p>' },
        location: 'Avataar Community Centre, Jaipur',
        startDate: new Date(Date.now() + 14 * 86400000),
        isPublished: true,
      },
      {
        slug: 'health-awareness-camp',
        title: { en: 'Health Awareness Camp', hi: 'स्वास्थ्य जागरूकता शिविर' },
        excerpt: { en: 'Free health checkups and awareness sessions.', hi: 'निःशुल्क स्वास्थ्य जांच।' },
        description: { en: '<p>Mobile health camp serving 500+ villagers with free checkups and medicines.</p>', hi: '<p>500+ ग्रामीणों को निःशुल्क जांच।</p>' },
        location: 'Rural Rajasthan',
        startDate: new Date(Date.now() + 30 * 86400000),
        isPublished: true,
      },
    ]);
  }

  if ((await PartnerModel.countDocuments()) === 0) {
    await PartnerModel.create([
      { name: { en: 'Tata Trusts', hi: 'टाटा ट्रस्ट्स' }, description: { en: 'Strategic CSR partner for education programs.', hi: 'शिक्षा कार्यक्रमों के लिए साझेदार।' }, partnerType: 'corporate', sortOrder: 1, isPublished: true },
      { name: { en: 'Infosys Foundation', hi: 'इन्फोसिस फाउंडेशन' }, description: { en: 'Technology and digital learning support.', hi: 'प्रौद्योगिकी सहायता।' }, partnerType: 'corporate', sortOrder: 2, isPublished: true },
      { name: { en: 'UNICEF India', hi: 'यूनिसेफ भारत' }, description: { en: 'Child welfare program collaboration.', hi: 'बाल कल्याण सहयोग।' }, partnerType: 'ngo', sortOrder: 3, isPublished: true },
      { name: { en: 'Rajasthan Govt.', hi: 'राजस्थान सरकार' }, description: { en: 'Government scheme implementation partner.', hi: 'सरकारी योजना साझेदार।' }, partnerType: 'government', sortOrder: 4, isPublished: true },
    ]);
  }

  if ((await VideoModel.countDocuments()) === 0) {
    await VideoModel.create([
      { title: { en: 'Avataar — Our Story', hi: 'अवतार — हमारी कहानी' }, description: { en: 'Documentary on our journey.', hi: 'हमारी यात्रा पर वृत्तचित्र।' }, youtubeId: 'dQw4w9WgXcQ', sortOrder: 1, isPublished: true },
      { title: { en: 'Education Program Impact', hi: 'शिक्षा कार्यक्रम प्रभाव' }, youtubeId: 'dQw4w9WgXcQ', sortOrder: 2, isPublished: true },
      { title: { en: 'Volunteer Testimonials', hi: 'स्वयंसेवक प्रशंसा' }, youtubeId: 'dQw4w9WgXcQ', sortOrder: 3, isPublished: true },
    ]);
  }

  if ((await FaqModel.countDocuments()) === 0) {
    await FaqModel.create({
      question: { en: 'How can I donate?', hi: 'मैं दान कैसे कर सकता हूं?' },
      answer: { en: '<p>Visit our Donate page or contact us for offline donations.</p>', hi: '<p>हमारे दान पृष्ठ पर जाएं।</p>' },
      category: 'donations',
      sortOrder: 1,
      isPublished: true,
    });
  }

  if ((await TestimonialModel.countDocuments()) === 0) {
    await TestimonialModel.create({
      name: { en: 'Anita Verma', hi: 'अनीता वर्मा' },
      role: { en: 'Volunteer', hi: 'स्वयंसेवक' },
      content: { en: 'Working with Avataar has been a life-changing experience.', hi: 'अवतार के साथ काम करना जीवन बदलने वाला अनुभव रहा है।' },
      rating: 5,
      isPublished: true,
      sortOrder: 1,
    });
  }

  if ((await SuccessStoryModel.countDocuments()) === 0) {
    await SuccessStoryModel.create({
      slug: 'education-transforms-village',
      title: { en: 'Education Transforms a Village', hi: 'शिक्षा ने बदली एक गांव की तस्वीर' },
      excerpt: { en: 'How our education program changed 200 lives.', hi: 'हमारे शिक्षा कार्यक्रम ने 200 जीवन बदले।' },
      content: { en: '<p>In a remote village in Rajasthan, our education initiative brought schooling to 200 children who had never attended school.</p>', hi: '<p>राजस्थान के एक दूरस्थ गांव में, हमारी शिक्षा पहल ने 200 बच्चों को स्कूल भेजा।</p>' },
      status: 'published',
      publishedAt: new Date(),
    });
  }

  logger.info('Demo CMS data seeded');
}

async function seedMembershipPlans(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;

  const count = await MembershipPlanModel.countDocuments();
  if (count > 0) return;

  await MembershipPlanModel.create([
    {
      name: { en: 'Associate Member', hi: 'सहयोगी सदस्य' },
      description: {
        en: 'Free annual membership for supporters who want to stay connected with our mission.',
        hi: 'समर्थकों के लिए निःशुल्क वार्षिक सदस्यता जो हमारे मिशन से जुड़े रहना चाहते हैं।',
      },
      slug: 'associate-member',
      planType: 'free',
      duration: 'annual',
      durationMonths: 12,
      feeAmountPaise: 0,
      benefits: {
        en: ['Newsletter access', 'Event invitations', 'Member portal access'],
        hi: ['न्यूज़लेटर', 'कार्यक्रम निमंत्रण', 'सदस्य पोर्टल'],
      },
      isActive: true,
      sortOrder: 1,
    },
    {
      name: { en: 'Regular Member', hi: 'नियमित सदस्य' },
      description: {
        en: 'Annual paid membership with full benefits including ID card and certificate.',
        hi: 'पूर्ण लाभों के साथ वार्षिक सशुल्क सदस्यता।',
      },
      slug: 'regular-member',
      planType: 'paid',
      duration: 'annual',
      durationMonths: 12,
      feeAmountPaise: 50000,
      benefits: {
        en: ['Member ID card', 'Membership certificate', 'Priority event access', 'Annual report'],
        hi: ['सदस्य आईडी कार्ड', 'सदस्यता प्रमाणपत्र', 'प्राथमिकता कार्यक्रम', 'वार्षिक रिपोर्ट'],
      },
      isActive: true,
      sortOrder: 2,
    },
    {
      name: { en: 'Lifetime Patron', hi: 'आजीवन संरक्षक' },
      description: {
        en: 'One-time contribution for lifetime membership and patron recognition.',
        hi: 'आजीवन सदस्यता और संरक्षक मान्यता के लिए एकमुश्त योगदान।',
      },
      slug: 'lifetime-patron',
      planType: 'paid',
      duration: 'lifetime',
      feeAmountPaise: 500000,
      benefits: {
        en: ['Lifetime membership', 'Patron recognition', 'ID card & certificate', 'Exclusive events'],
        hi: ['आजीवन सदस्यता', 'संरक्षक मान्यता', 'आईडी कार्ड और प्रमाणपत्र', 'विशेष कार्यक्रम'],
      },
      isActive: true,
      sortOrder: 3,
    },
  ]);

  logger.info('Membership plans seeded');
}

async function seedDemoCampaigns(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const count = await CrowdfundingCampaignModel.countDocuments();
  if (count > 0) return;

  await CrowdfundingCampaignModel.insertMany([
    {
      name: { en: 'Education for Every Child', hi: 'हर बच्चे के लिए शिक्षा' },
      slug: 'education-for-every-child',
      summary: { en: 'Help us provide quality education to 500 underprivileged children.', hi: '500 वंचित बच्चों को गुणवत्तापूर्ण शिक्षा प्रदान करने में मदद करें।' },
      story: { en: 'Our education campaign aims to bridge the learning gap for children in rural communities through scholarships, school supplies, and digital learning tools.', hi: 'हमारा शिक्षा अभियान छात्रवृत्ति और डिजिटल शिक्षा के माध्यम से ग्रामीण बच्चों की मदद करता है।' },
      targetAmountPaise: 100000000,
      collectedAmountPaise: 32500000,
      donorCount: 142,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      status: 'published',
      isFeatured: true,
    },
    {
      name: { en: 'Healthcare Outreach', hi: 'स्वास्थ्य सेवा आउटरीच' },
      slug: 'healthcare-outreach',
      summary: { en: 'Fund mobile health camps and free medicines for remote villages.', hi: 'दूरदराज़ के गाँवों के लिए मोबाइल स्वास्थ्य शिविर।' },
      story: { en: 'We run monthly health camps providing free checkups, medicines, and health awareness sessions in underserved areas.', hi: 'हम मासिक स्वास्थ्य शिविर चलाते हैं जो निःशुल्क जांच और दवाइयाँ प्रदान करते हैं।' },
      targetAmountPaise: 50000000,
      collectedAmountPaise: 18750000,
      donorCount: 89,
      startDate: new Date('2026-02-01'),
      endDate: new Date('2026-11-30'),
      status: 'published',
      isFeatured: true,
    },
  ]);
  logger.info('Demo campaigns seeded');
}

async function seedVolunteerOpportunities(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const count = await VolunteerOpportunityModel.countDocuments();
  if (count > 0) return;

  const superAdmin = await UserModel.findOne({ email: env.SEED_SUPER_ADMIN_EMAIL });
  if (!superAdmin) {
    logger.warn('Skipping volunteer opportunity seed — super admin not found.');
    return;
  }

  await VolunteerOpportunityModel.insertMany([
    {
      title: { en: 'Community Health Camp', hi: 'सामुदायिक स्वास्थ्य शिविर' },
      description: {
        en: 'Assist medical staff with registration, crowd management, and health awareness sessions at our monthly health camp.',
        hi: 'मासिक स्वास्थ्य शिविर में पंजीकरण और स्वास्थ्य जागरूकता सत्रों में सहायता करें।',
      },
      location: 'Jaipur, Rajasthan',
      startDate: new Date('2026-08-15'),
      endDate: new Date('2026-08-15'),
      slots: 20,
      assignedCount: 0,
      skillsRequired: ['communication', 'healthcare'],
      status: 'open',
      createdBy: superAdmin._id,
    },
    {
      title: { en: 'Education Support Drive', hi: 'शिक्षा सहायता अभियान' },
      description: {
        en: 'Help distribute school supplies and conduct reading sessions for children in rural communities.',
        hi: 'ग्रामीण समुदायों में बच्चों को स्कूल सामग्री वितरित करने और पढ़ने के सत्र आयोजित करने में मदद करें।',
      },
      location: 'Udaipur, Rajasthan',
      startDate: new Date('2026-09-01'),
      endDate: new Date('2026-09-07'),
      slots: 15,
      assignedCount: 0,
      skillsRequired: ['teaching', 'communication'],
      status: 'open',
      createdBy: superAdmin._id,
    },
  ]);

  logger.info('Volunteer opportunities seeded');
}

async function seedDemoPrograms(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const count = await ProgramModel.countDocuments();
  if (count > 0) return;

  const program = await ProgramModel.create({
    name: { en: 'Education for All', hi: 'हर बच्चे के लिए शिक्षा' },
    slug: 'education-for-all',
    summary: {
      en: 'Providing quality education to underprivileged children across rural communities.',
      hi: 'ग्रामीण समुदायों में वंचित बच्चों को गुणवत्तापूर्ण शिक्षा प्रदान करना।',
    },
    description: {
      en: '<p>Our flagship education program supports scholarships, school supplies, and digital learning for children in need.</p>',
      hi: '<p>हमारा प्रमुख शिक्षा कार्यक्रम जरूरतमंद बच्चों को छात्रवृत्ति और स्कूल सामग्री प्रदान करता है।</p>',
    },
    status: 'published',
    isFeatured: true,
    beneficiaryCount: 2,
    impactMetrics: [
      { name: 'Children Enrolled', value: 500, unit: 'students', period: '2025-26' },
      { name: 'Schools Supported', value: 12, unit: 'schools' },
    ],
    milestones: [
      { title: 'Enroll 500 students', targetDate: new Date('2026-06-30') },
    ],
  });

  await ProjectModel.create({
    programId: program._id,
    name: { en: 'Digital Learning Initiative', hi: 'डिजिटल शिक्षा पहल' },
    description: {
      en: '<p>Setting up digital classrooms in 5 rural schools with tablets and internet connectivity.</p>',
      hi: '<p>5 ग्रामीण स्कूलों में टैबलेट और इंटरनेट के साथ डिजिटल कक्षाएं स्थापित करना।</p>',
    },
    status: 'in_progress',
    budgetPaise: 25000000,
  });

  await BeneficiaryModel.insertMany([
    {
      beneficiaryNumber: 'BEN-DEMO001',
      fullName: 'Priya Sharma',
      gender: 'female',
      city: 'Jaipur',
      state: 'Rajasthan',
      programId: program._id,
      aadhaarEncrypted: encrypt('987654321098'),
      status: 'active',
      enrolledAt: new Date('2025-04-01'),
    },
    {
      beneficiaryNumber: 'BEN-DEMO002',
      fullName: 'Amit Singh',
      gender: 'male',
      city: 'Udaipur',
      state: 'Rajasthan',
      programId: program._id,
      aadhaarEncrypted: encrypt('876543210987'),
      bankAccountEncrypted: encrypt('12345678901234'),
      bankIfsc: 'SBIN0001234',
      status: 'active',
      enrolledAt: new Date('2025-05-15'),
    },
  ]);

  logger.info('Demo programs, beneficiaries, and projects seeded');
}

async function seedOrgTaxDetails(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const settings = await getOrganizationSettings();
  if (!settings.pan) {
    settings.pan = 'AACTA1234A';
    settings.eightyGNumber = 'AACTA1234AF20201';
    settings.registrationNumber = 'NGO/2020/001234';
    await settings.save();
    logger.info('Organization tax details seeded');
  }
}

async function seedDemoFinanceData(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const fundCount = await FundModel.countDocuments();
  if (fundCount > 0) return;

  const fy = '2025-26';
  const fund = await FundModel.create({
    name: 'General Operations Fund',
    description: 'Primary unrestricted fund for day-to-day NGO operations.',
    fundType: 'unrestricted',
    balancePaise: 500000000,
    currency: 'INR',
    isActive: true,
  });

  const accounts = await AccountModel.insertMany([
    {
      accountNumber: 'XXXX1234',
      bankName: 'State Bank of India',
      accountName: 'Avataar NGO - Current Account',
      accountType: 'current',
      fundId: fund._id,
      balancePaise: 350000000,
      isActive: true,
    },
    {
      accountNumber: 'XXXX5678',
      bankName: 'HDFC Bank',
      accountName: 'Avataar NGO - Savings Account',
      accountType: 'savings',
      fundId: fund._id,
      balancePaise: 150000000,
      isActive: true,
    },
  ]);
  const primaryAccount = accounts[0];
  if (!primaryAccount) return;

  const budget = await BudgetModel.create({
    name: 'Education Program FY 2025-26',
    fundId: fund._id,
    category: 'Education',
    allocatedAmountPaise: 100000000,
    spentAmountPaise: 15000000,
    financialYear: fy,
    status: 'active',
  });

  await ExpenseModel.insertMany([
    {
      expenseNumber: 'AVA-EXP-2026-000001',
      title: 'School Supplies - Q1',
      description: 'Notebooks, pens, and learning materials for 200 students.',
      amountPaise: 8500000,
      category: 'Education',
      fundId: fund._id,
      accountId: primaryAccount._id,
      budgetId: budget._id,
      status: 'paid',
      financialYear: fy,
      paidAt: new Date('2026-04-15'),
    },
    {
      expenseNumber: 'AVA-EXP-2026-000002',
      title: 'Teacher Training Workshop',
      description: 'Two-day training workshop for 15 teachers.',
      amountPaise: 6500000,
      category: 'Education',
      fundId: fund._id,
      accountId: primaryAccount._id,
      budgetId: budget._id,
      status: 'submitted',
      financialYear: fy,
    },
  ]);

  logger.info('Demo finance data seeded');
}

async function seedDemoMeetings(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;
  const count = await MeetingModel.countDocuments();
  if (count > 0) return;

  const meeting = await MeetingModel.create({
    title: 'Board of Directors Meeting — Q1 2026',
    date: new Date('2026-04-15T10:00:00+05:30'),
    location: 'Avataar NGO Office, Jaipur',
    status: 'scheduled',
    attendees: [
      { name: 'Rajesh Kumar', email: 'rajesh@avataar.org', role: 'Board Chair' },
      { name: 'Dr. Priya Sharma', email: 'priya@avataar.org', role: 'Executive Director' },
      { name: 'Anil Mehta', email: 'anil@avataar.org', role: 'Treasurer' },
    ],
    isRestricted: false,
    description: 'Quarterly board meeting to review program progress, finances, and governance matters.',
  });

  await MeetingAgendaModel.insertMany([
    {
      meetingId: meeting._id,
      title: 'Welcome and Quorum Confirmation',
      sortOrder: 1,
      durationMinutes: 10,
      presenter: 'Rajesh Kumar',
    },
    {
      meetingId: meeting._id,
      title: 'Financial Report — Q1 FY 2025-26',
      description: 'Review of income, expenses, and fund balances for the quarter.',
      sortOrder: 2,
      durationMinutes: 30,
      presenter: 'Anil Mehta',
    },
    {
      meetingId: meeting._id,
      title: 'Program Impact Update',
      description: 'Education for All program progress and beneficiary outcomes.',
      sortOrder: 3,
      durationMinutes: 25,
      presenter: 'Dr. Priya Sharma',
    },
    {
      meetingId: meeting._id,
      title: 'Any Other Business & Adjournment',
      sortOrder: 4,
      durationMinutes: 15,
    },
  ]);

  logger.info('Demo meeting with agenda seeded');
}

const DEMO_ROLE_PASSWORD = 'DemoRole123!';

const DEMO_ROLE_USERS: Array<{ role: RoleName; email: string; name: string }> = [
  { role: 'ngo_admin', email: 'ngo.admin@example.org', name: 'NGO Admin Demo' },
  { role: 'finance_manager', email: 'finance@example.org', name: 'Finance Manager Demo' },
  { role: 'program_manager', email: 'program@example.org', name: 'Program Manager Demo' },
  { role: 'content_manager', email: 'content@example.org', name: 'Content Manager Demo' },
  { role: 'volunteer_coordinator', email: 'volunteer.coord@example.org', name: 'Volunteer Coordinator Demo' },
  { role: 'auditor', email: 'auditor@example.org', name: 'Auditor Demo' },
  { role: 'staff', email: 'staff@example.org', name: 'Staff Demo' },
  { role: 'member', email: 'member@example.org', name: 'Member Demo' },
  { role: 'donor', email: 'donor@example.org', name: 'Donor Demo' },
  { role: 'volunteer', email: 'volunteer@example.org', name: 'Volunteer Demo' },
  { role: 'beneficiary', email: 'beneficiary@example.org', name: 'Beneficiary Demo' },
];

async function seedDemoRoleUsers(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;

  const passwordHash = await hashPassword(DEMO_ROLE_PASSWORD);
  let created = 0;

  for (const demoUser of DEMO_ROLE_USERS) {
    const existing = await UserModel.findOne({ email: demoUser.email });
    if (existing) continue;

    const role = await RoleModel.findOne({ name: demoUser.role });
    if (!role) {
      logger.warn({ role: demoUser.role }, 'Skipping demo user — role not found');
      continue;
    }

    await UserModel.create({
      name: demoUser.name,
      email: demoUser.email,
      passwordHash,
      roles: [role._id],
      emailVerified: true,
      isActive: true,
      mustChangePassword: false,
      preferredLanguage: 'en',
    });
    created += 1;
  }

  if (created > 0) {
    logger.info(
      { count: created, password: DEMO_ROLE_PASSWORD },
      'Demo role users created (password logged once — change in production)',
    );
  }
}

function demoPersonalInfo(email: string, fullName: string) {
  return {
    fullName,
    dateOfBirth: new Date('1990-05-15'),
    gender: 'other' as const,
    email,
    mobile: '9876543210',
    address: '12 Demo Street',
    city: 'Jaipur',
    state: 'Rajasthan',
    postalCode: '302001',
    occupation: 'Demo Applicant',
    education: 'Graduate',
    preferredLanguage: 'en' as const,
  };
}

async function seedPendingApprovals(): Promise<void> {
  if (!env.SEED_DEMO_DATA) return;

  const plan = await MembershipPlanModel.findOne({ slug: 'associate-member' });
  if (!plan) return;

  const membershipPending = await MembershipApplicationModel.countDocuments({
    status: { $in: ['submitted', 'under_review', 'payment_pending'] },
  });
  if (membershipPending === 0) {
    await MembershipApplicationModel.insertMany([
      {
        applicationNumber: 'AVA-APP-2026-000101',
        planId: plan._id,
        status: 'submitted',
        personalInfo: demoPersonalInfo('pending.member1@example.org', 'Pending Member One'),
        emergencyContact: { name: 'Emergency Contact', mobile: '9876543211', relation: 'Spouse' },
        identityDocument: { type: 'aadhaar', numberEncrypted: encrypt('123456789012') },
        reasonForJoining: 'I want to support Avataar community programs.',
        consentGiven: true,
        declarationAccepted: true,
        submittedAt: new Date(),
        statusHistory: [{ status: 'submitted', createdAt: new Date() }],
      },
      {
        applicationNumber: 'AVA-APP-2026-000102',
        planId: plan._id,
        status: 'under_review',
        personalInfo: demoPersonalInfo('pending.member2@example.org', 'Pending Member Two'),
        emergencyContact: { name: 'Emergency Contact', mobile: '9876543212', relation: 'Parent' },
        identityDocument: { type: 'pan', numberEncrypted: encrypt('ABCDE1234F') },
        reasonForJoining: 'Interested in education outreach volunteer coordination.',
        consentGiven: true,
        declarationAccepted: true,
        submittedAt: new Date(),
        statusHistory: [
          { status: 'submitted', createdAt: new Date(Date.now() - 86400000) },
          { status: 'under_review', createdAt: new Date() },
        ],
      },
    ]);
    logger.info('Demo pending membership applications seeded');
  }

  const volunteerPending = await VolunteerApplicationModel.countDocuments({
    status: { $in: ['submitted', 'under_review'] },
  });
  if (volunteerPending === 0) {
    await VolunteerApplicationModel.create({
      applicationNumber: 'AVA-VOL-2026-000101',
      status: 'submitted',
      personalInfo: demoPersonalInfo('pending.volunteer@example.org', 'Pending Volunteer Applicant'),
      emergencyContact: { name: 'Emergency Contact', mobile: '9876543213', relation: 'Sibling' },
      skills: ['communication', 'teaching'],
      availability: 'Weekends',
      motivation: 'I want to contribute to community education programs.',
      consentGiven: true,
      declarationAccepted: true,
      submittedAt: new Date(),
      statusHistory: [{ status: 'submitted', createdAt: new Date() }],
    });
    logger.info('Demo pending volunteer application seeded');
  }

  const campaignPending = await CrowdfundingCampaignModel.countDocuments({ status: 'pending_approval' });
  if (campaignPending === 0) {
    await CrowdfundingCampaignModel.create({
      name: { en: 'Women Livelihood Fund', hi: 'महिला आजीविका कोष' },
      slug: 'women-livelihood-fund',
      summary: { en: 'Micro-grants for women entrepreneurs in rural Rajasthan.', hi: 'ग्रामीण महिला उद्यमियों के लिए सूक्ष्म अनुदान।' },
      story: { en: 'Pending admin approval before publishing this campaign.', hi: 'प्रकाशन से पहले व्यवस्थापक अनुमोदन लंबित।' },
      targetAmountPaise: 75000000,
      collectedAmountPaise: 0,
      donorCount: 0,
      startDate: new Date('2026-08-01'),
      endDate: new Date('2027-03-31'),
      status: 'pending_approval',
      isFeatured: false,
    });
    logger.info('Demo pending campaign seeded');
  }
}

export async function seedDatabase(): Promise<void> {
  if (!env.SEED_DATABASE) {
    logger.info('Database seeding skipped (SEED_DATABASE=false)');
    return;
  }

  await connectDatabase();
  await seedPermissions();
  await seedRoles();
  await seedSuperAdmin();
  await seedDemoCmsData();
  await seedMembershipPlans();
  await seedDemoCampaigns();
  await seedDemoPrograms();
  await seedVolunteerOpportunities();
  await seedOrgTaxDetails();
  await seedDemoFinanceData();
  await seedDemoMeetings();
  await seedDemoRoleUsers();
  await seedPendingApprovals();
  await seedNotificationTemplates();
  logger.info('Database seeding completed');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error({ err: error }, 'Seed failed');
      process.exit(1);
    });
}
