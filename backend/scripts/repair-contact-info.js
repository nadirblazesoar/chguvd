/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');

function getCompanySlug(companyName) {
  if (!companyName) return 'exhibitor';
  const trimmed = companyName.trim();
  if (/^novatech/i.test(trimmed)) {
    return 'novatech';
  }
  let cleaned = trimmed.replace(
    /\b(solutions|technologies|technology|systems|limited|ltd|pvt|corporation|corp|inc|group|labs|laboratories|healthcare|diagnostics|network|international|services|company|pakistan)\b/gi,
    ''
  ).trim();
  let slug = cleaned.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) {
    slug = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  return slug;
}

const PK_MOBILE_PREFIXES = ['300', '301', '302', '312', '321', '322', '333', '334', '345', '346'];

function generatePakistaniMobile(index) {
  const prefix = PK_MOBILE_PREFIXES[index % PK_MOBILE_PREFIXES.length];
  const num = String(1000000 + ((index * 3719) % 9000000)).padStart(7, '0');
  return `+92 ${prefix}-${num}`;
}

async function repairContactInfo() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI is not defined in .env');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB successfully.');

  const exhibitors = await User.find({ role: 'exhibitor' });
  console.log(`Found ${exhibitors.length} exhibitor records in the database.`);

  let repairedCount = 0;

  for (let i = 0; i < exhibitors.length; i++) {
    const exh = exhibitors[i];
    const companyName = exh.companyDetails?.companyName || exh.name || 'Exhibitor';
    const isDemo = exh.email === 'exhibitor.demo@example.com' || /^novatech/i.test(companyName);

    let phone = exh.contactInfo?.phone;
    let website = exh.contactInfo?.website;

    let needsRepair = false;

    // Check if phone is empty, missing, or not in +92 3XX-XXXXXXX format
    if (!phone || phone === 'Not Specified' || phone === '') {
      phone = isDemo ? '+92 300-1234567' : generatePakistaniMobile(i);
      needsRepair = true;
    } else if (phone.startsWith('03')) {
      phone = `+92 ${phone.slice(1)}`;
      needsRepair = true;
    } else if (!phone.startsWith('+92')) {
      phone = isDemo ? '+92 300-1234567' : generatePakistaniMobile(i);
      needsRepair = true;
    }

    // Check if website is empty or missing
    if (!website || website === '') {
      const slug = getCompanySlug(companyName);
      website = `https://${slug}.example.com`;
      needsRepair = true;
    } else if (isDemo && !website.includes('novatech.example.com')) {
      website = 'https://novatech.example.com';
      needsRepair = true;
    }

    if (needsRepair) {
      exh.contactInfo = { phone, website };
      await exh.save();
      repairedCount++;
    }
  }

  console.log('==================================================');
  console.log(`REPAIR COMPLETE: Repaired ${repairedCount} of ${exhibitors.length} exhibitor records.`);
  console.log('==================================================');

  await mongoose.disconnect();
}

repairContactInfo().catch((err) => {
  console.error('Repair script encountered an error:', err);
  process.exit(1);
});
